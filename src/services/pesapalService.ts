/**
 * @fileOverview Service for interacting with the PesaPal v3 API.
 */

export interface PesaPalStatusResponse {
  payment_method: string;
  amount: number;
  created_date: string;
  confirmation_code: string;
  payment_status_description: string;
  description: string;
  message: string;
  payment_account: string;
  status_code: number; // 1 = Success, 0 = Failed, 2 = Refunded
  merchant_reference: string;
  currency: string;
}

export async function getPesaPalAccessToken(): Promise<string> {
  const consumerKey = process.env.PESAPAL_CONSUMER_KEY;
  const consumerSecret = process.env.PESAPAL_CONSUMER_SECRET;
  const baseUrl = process.env.PESAPAL_BASE_URL || "https://cybqa.pesapal.com/pesapalv3";

  if (!consumerKey || !consumerSecret) {
    throw new Error("PesaPal credentials are not configured in environment variables.");
  }

  const response = await fetch(`${baseUrl}/api/Auth/RequestToken`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: JSON.stringify({
      consumer_key: consumerKey,
      consumer_secret: consumerSecret,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to get PesaPal access token: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return data.token;
}

export async function getTransactionStatus(orderTrackingId: string): Promise<PesaPalStatusResponse> {
  const baseUrl = process.env.PESAPAL_BASE_URL || "https://cybqa.pesapal.com/pesapalv3";
  const token = await getPesaPalAccessToken();

  const response = await fetch(
    `${baseUrl}/api/Transactions/GetTransactionStatus?orderTrackingId=${orderTrackingId}`,
    {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Accept": "application/json",
        "Content-Type": "application/json",
      },
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to get transaction status: ${response.status} ${errorText}`);
  }

  return response.json();
}

export async function registerIPN(url: string): Promise<any> {
  const baseUrl = process.env.PESAPAL_BASE_URL || "https://cybqa.pesapal.com/pesapalv3";
  const token = await getPesaPalAccessToken();

  const response = await fetch(`${baseUrl}/api/URLSetup/RegisterIPN`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Accept": "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      url: url,
      ipn_notification_type: "GET",
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to register IPN: ${response.status} ${errorText}`);
  }

  return response.json();
}

export async function getIpnList(): Promise<any[]> {
  const baseUrl = process.env.PESAPAL_BASE_URL || "https://cybqa.pesapal.com/pesapalv3";
  const token = await getPesaPalAccessToken();

  const response = await fetch(`${baseUrl}/api/URLSetup/GetIpnList`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Accept": "application/json",
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to get IPN list: ${response.status} ${errorText}`);
  }

  return response.json();
}

export async function submitOrder(orderRequest: any): Promise<any> {
  const baseUrl = process.env.PESAPAL_BASE_URL || "https://cybqa.pesapal.com/pesapalv3";
  const token = await getPesaPalAccessToken();

  const response = await fetch(`${baseUrl}/api/Transactions/SubmitOrderRequest`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Accept": "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(orderRequest),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to submit order: ${response.status} ${errorText}`);
  }

  return response.json();
}
