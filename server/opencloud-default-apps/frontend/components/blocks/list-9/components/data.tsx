"use client"

import { type ReactNode } from "react"
import { CodeIcon, ScanSearchIcon, SparklesIcon, MessageSquareIcon, ShoppingCartIcon } from "lucide-react"

// ── Types ──

export type ManualIntegrationItem = {
  id: string
  name: string
  description: string
  icon: ReactNode
}

// ── Data ──

export const MANUAL_INTEGRATION_ITEMS: ManualIntegrationItem[] = [
  {
    id: "data-cleaning",
    name: "Data Cleaning",
    description:
      "Automated pipeline to clean and format..",
    icon: (
      <CodeIcon aria-hidden="true" />
    ),
  },
  {
    id: "anomaly-detection",
    name: "Anomaly Detection",
    description: "Identify irregular patterns in financial or..",
    icon: (
      <ScanSearchIcon aria-hidden="true" />
    ),
  },
  {
    id: "recommendation-engine",
    name: "Recommendation Engine",
    description: "AI-driven product or content recomme..",
    icon: (
      <SparklesIcon aria-hidden="true" />
    ),
  },
  {
    id: "chatbot-support",
    name: "Chatbot Support",
    description: "Conversational assistant for customer..",
    icon: (
      <MessageSquareIcon aria-hidden="true" />
    ),
  },
  {
    id: "fraud-monitoring",
    name: "Fraud Monitoring",
    description: "Real-time alerts for suspicious transac..",
    icon: (
      <ShoppingCartIcon aria-hidden="true" />
    ),
  },
]