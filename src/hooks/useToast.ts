import { useState } from "react";

interface ToastProps {
  title?: string;
  description?: string;
  variant?: "default" | "destructive";
}

export function useToast() {
  const [toasts, setToasts] = useState<ToastProps[]>([]);

  const toast = ({ title, description, variant = "default" }: ToastProps) => {
    // Simple console log for now as a placeholder for a real UI toast system
    const message = description ? `${title} - ${description}` : title;
    console.log(`[Toast ${variant}]: ${message}`);
    
    // In a real app, this would trigger a UI update
    // For this demonstration, we'll just log to console.
    // We could implement a full toast provider if needed.
  };

  return { toast, toasts };
}
