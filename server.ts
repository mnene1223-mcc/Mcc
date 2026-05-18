import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { createClient } from "@supabase/supabase-js";
import { getTransactionStatus, registerIPN, getIpnList, submitOrder } from "./src/services/pesapalService";
import dotenv from "dotenv";
import { v4 as uuidv4 } from "uuid";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Supabase Service Client (for server-side operations)
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabase = (supabaseUrl && supabaseServiceKey) 
    ? createClient(supabaseUrl, supabaseServiceKey) 
    : null;

  app.use(express.json());

  // API routes go here FIRST
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  /**
   * AI Identity Verification
   */
  app.post("/api/verify-identity", async (req, res) => {
    const { profilePhotoUrl, selfieDataUri, userId } = req.body;

    if (!profilePhotoUrl || !selfieDataUri || !userId) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    try {
      // 1. Fetch the profile photo as base64
      const profilePhotoRes = await fetch(profilePhotoUrl);
      const profilePhotoBlob = await profilePhotoRes.arrayBuffer();
      const profilePhotoBase64 = Buffer.from(profilePhotoBlob).toString('base64');

      // 2. Prepare Gemini prompt
      const selfieBase64 = selfieDataUri.split(',')[1];
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              { text: "Compare these two images. One is a profile photo, the other is a selfie for verification. Do they appear to be the same person? Return a JSON object with 'isMatch' (boolean) and 'confidence' (number 0-1)." },
              { inlineData: { data: profilePhotoBase64, mimeType: "image/jpeg" } },
              { inlineData: { data: selfieBase64, mimeType: "image/jpeg" } }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isMatch: { type: Type.BOOLEAN },
              confidence: { type: Type.NUMBER }
            },
            required: ["isMatch", "confidence"]
          }
        }
      });

      const result = JSON.parse(response.text);

      if (result.isMatch && result.confidence >= 0.8) {
        if (supabase) {
          // Update profile verification status
          await supabase.from("profiles").update({ is_verified: true }).eq("id", userId);
          // Update balance verification status (mirroring client logic)
          await supabase.from("balances").update({ is_verified: true }).eq("id", userId);
          
          console.log(`[AI Verification] User ${userId} verified successfully (Confidence: ${result.confidence})`);
        }
        res.json({ isMatch: true, confidence: result.confidence });
      } else {
        res.json({ isMatch: false, confidence: result.confidence });
      }
    } catch (error: any) {
      console.error("[Verification Error]:", error.message);
      res.status(500).json({ error: error.message });
    }
  });

  /**
   * PesaPal Diagnostics endpoint.
   * Helps register and verify IPN configuration.
   */
  app.get("/api/diagnostics/pesapal", async (req, res) => {
    const consumerKey = process.env.PESAPAL_CONSUMER_KEY;
    const consumerSecret = process.env.PESAPAL_CONSUMER_SECRET;
    const ipnUrl = process.env.PESAPAL_IPN_URL;
    const baseUrl = process.env.PESAPAL_BASE_URL || "https://cybqa.pesapal.com/pesapalv3";
    const isLive = baseUrl.includes("pay.pesapal.com");

    if (!consumerKey || !consumerSecret) {
      return res.status(400).json({
        status: "Config Error",
        environment: isLive ? "LIVE" : "SANDBOX",
        message: "PesaPal credentials missing. Please set PESAPAL_CONSUMER_KEY and PESAPAL_CONSUMER_SECRET in settings.",
        pesapal_portal: isLive ? "https://www.pesapal.com/dashboard" : "https://cybqa.pesapal.com/pesapalv3"
      });
    }

    try {
      let registrationAttempt = null;
      if (ipnUrl) {
        // Try to register the IPN for the configured URL
        registrationAttempt = await registerIPN(ipnUrl);
      }
      
      // Fetch all currently registered IPNs
      const ipnList = await getIpnList();

      // Find if our URL is already in the list
      const currentIpn = Array.isArray(ipnList) 
        ? ipnList.find((item: any) => item.url === ipnUrl)
        : null;

      res.json({
        message: "PesaPal Diagnostics",
        status: "Connected",
        environment: isLive ? "LIVE" : "SANDBOX",
        base_url: baseUrl,
        target_url: ipnUrl || "Not set (PESAPAL_IPN_URL missing)",
        instruction: currentIpn 
          ? `SUCCESS! Your IPN ID is found. Use the value in 'recommended_ipn_id' below for your PESAPAL_IPN_ID variable.` 
          : ipnUrl 
            ? `IPN URL configured but not appearing in list yet. Registration attempt status: ${registrationAttempt?.status || 'Unknown'}.`
            : `STEP 1: Set PESAPAL_IPN_URL to your public webhook URL (e.g. https://mcc-snowy.vercel.app/api/webhooks/pesapal). Then refresh this page.`,
        recommended_ipn_id: currentIpn?.ipn_id || "Not found yet",
        registration_attempt: registrationAttempt,
        currently_registered_ipns: ipnList
      });
    } catch (error: any) {
      console.error("[PesaPal Diagnostics Error]:", error.message);
      res.status(500).json({
        error: "Diagnostics Failed",
        environment: isLive ? "LIVE" : "SANDBOX",
        message: error.message,
        tip: "Check if your PESAPAL_CONSUMER_KEY matches the environment (Sandbox vs Live)."
      });
    }
  });

  app.post("/api/payments/pesapal/initiate", async (req, res) => {
    const { amount, userData } = req.body;
    const ipnId = process.env.PESAPAL_IPN_ID;

    if (!ipnId) {
      return res.status(500).json({ success: false, error: "PESAPAL_IPN_ID is not configured." });
    }

    const merchantReference = `MF_${userData.uid}_${Date.now()}`;

    const orderRequest = {
      id: merchantReference,
      currency: "KES",
      amount: amount,
      description: "MatchFlow Coin Recharge",
      callback_url: `${req.protocol}://${req.get('host')}/recharge`,
      notification_id: ipnId,
      billing_address: {
        email_address: userData.email,
        phone_number: "",
        country_code: "KE",
        first_name: userData.name,
        middle_name: "",
        last_name: "",
        line_1: "Nairobi",
        line_2: "",
        city: "Nairobi",
        state: "",
        postal_code: "",
        zip_code: ""
      }
    };

    try {
      const response = await submitOrder(orderRequest);
      res.json({ success: true, redirect_url: response.redirect_url, order_tracking_id: response.order_tracking_id });
    } catch (error: any) {
      console.error("[PesaPal Initiation Error]:", error.message);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  /**
   * PesaPal Webhook (IPN) endpoint.
   * PesaPal calls this endpoint via GET when a transaction status changes.
   */
  app.get("/api/webhooks/pesapal", async (req, res) => {
    const orderTrackingId = req.query.OrderTrackingId as string;
    const merchantReference = req.query.OrderMerchantReference as string;

    console.log(`[PesaPal Webhook] Received notification: ID=${orderTrackingId}, Ref=${merchantReference}`);

    if (!orderTrackingId || !merchantReference) {
      return res.status(400).json({ status: 'Invalid Request' });
    }

    if (!supabase) {
      console.warn("[PesaPal Webhook] Supabase service client not initialized. Payment not processed.");
      return res.status(500).json({ status: 'Server Configuration Error' });
    }

    try {
      // 1. Verify transaction status with PesaPal API to ensure legitimacy
      const status = await getTransactionStatus(orderTrackingId);
      
      // status_code 1 = Completed/Success in PesaPal v3
      if (status && status.status_code === 1) {
        
        // MerchantReference format is typically MF_{uid}_{timestamp}
        const parts = merchantReference.split('_');
        const uid = parts[1];
        const amount = status.amount;

        if (!uid) {
          console.error(`[PesaPal] Could not extract UID from reference: ${merchantReference}`);
          return res.status(400).json({ status: 'Invalid Reference' });
        }

        // 2. Avoid duplicate fulfillment by checking payment_history
        const { data: existingPayment } = await supabase
          .from("payment_history")
          .select("id")
          .eq("tracking_id", orderTrackingId)
          .maybeSingle();
        
        if (existingPayment) {
          console.log(`[PesaPal] Already processed tracking ID: ${orderTrackingId}`);
          return res.json({ OrderTrackingId: orderTrackingId, status: 'Already Processed' });
        }

        // 3. Map currency-specific amount to Coins
        // Logic should match client-side packages
        let coinsToAward = 0;
        if (amount >= 1800) coinsToAward = 20000;
        else if (amount >= 1000) coinsToAward = 10000;
        else if (amount >= 550) coinsToAward = 5000;
        else if (amount >= 230) coinsToAward = 2000;
        else if (amount >= 120) coinsToAward = 1000;
        else if (amount >= 80) coinsToAward = 500;
        else if (amount >= 1) coinsToAward = 200; 

        if (coinsToAward > 0) {
          // Fetch current coins from balances table
          const { data: balanceData } = await supabase
            .from("balances")
            .select("coins")
            .eq("id", uid)
            .single();
          
          const currentCoins = balanceData?.coins || 0;

          // Award Coins in balances table
          const { error: updateError } = await supabase
            .from("balances")
            .update({ 
              coins: currentCoins + coinsToAward,
              updated_at: new Date().toISOString()
            })
            .eq("id", uid);

          if (updateError) throw updateError;

          // Log History for Audit
          await supabase
            .from("coin_history")
            .insert({
              user_id: uid,
              amount: coinsToAward,
              type: 'recharge',
              description: `PesaPal: KES ${amount} (${status.payment_method})`,
              created_at: new Date().toISOString()
            });

          // Mark payment as fulfilled
          await supabase
            .from("payment_history")
            .insert({
              user_id: uid,
              tracking_id: orderTrackingId,
              merchant_reference: merchantReference,
              amount,
              coins: coinsToAward,
              status: 'success',
              payment_method: status.payment_method,
              created_at: new Date().toISOString()
            });

          console.log(`[PesaPal] Fulfilled ${coinsToAward} coins for user ${uid}`);
        }
      }

      // Respond back to PesaPal that we received the notification
      res.json({
        OrderTrackingId: orderTrackingId,
        status: 'OK'
      });
    } catch (error: any) {
      console.error("[PesaPal Webhook Error]:", error.message);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
