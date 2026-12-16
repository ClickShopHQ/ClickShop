/**
 * Order pages texts (order confirmed, order details, transfer actions).
 * English values are the template's original strings, unchanged.
 */
import type { StoreLang } from "../types"

/** "not_fulfilled" → "Not fulfilled": the template's own English formatting of a Medusa status. */
const formatStatus = (str: string) => {
  const formatted = str.split("_").join(" ")
  return formatted.slice(0, 1).toUpperCase() + formatted.slice(1)
}

/** Medusa fulfillment + payment statuses in Hebrew. Unknown → the English formatting. */
const heStatuses: Record<string, string> = {
  not_fulfilled: "טרם נשלח",
  partially_fulfilled: "נשלח חלקית",
  fulfilled: "מוכן למשלוח",
  partially_shipped: "נשלח חלקית",
  shipped: "נשלח",
  partially_delivered: "נמסר חלקית",
  delivered: "נמסר",
  canceled: "בוטל",
  not_paid: "לא שולם",
  awaiting: "ממתין לתשלום",
  authorized: "מאושר",
  partially_authorized: "מאושר חלקית",
  captured: "שולם",
  partially_captured: "שולם חלקית",
  partially_refunded: "זוכה חלקית",
  refunded: "זוכה",
  requires_action: "נדרשת פעולה",
}

const en = {
  metaTitle: "Order Confirmed",
  metaDescription: "You purchase was successful",

  // order completed
  thankYou: "Thank you!",
  // digital products (order.metadata.cs_downloads)
  downloads: "Your downloads",
  downloadsHint: (n: number, date: string) => `Each link works ${n} times, until ${date}.`,
  download: "Download",
  downloadsPending: "Your download link will appear here once the payment is confirmed. Refresh the page in a moment.",
  placed: "Your order was placed successfully.",
  summary: "Summary",

  // order details
  sentTo: "We have sent the order confirmation details to",
  orderDate: "Order date:",
  orderNumber: "Order number:",
  orderStatus: "Order status:",
  paymentStatus: "Payment status:",
  status: (s: string) => formatStatus(s),
  detailsTitle: "Order details",
  backToOverview: "Back to overview",

  // order summary
  orderSummary: "Order Summary",
  subtotal: "Subtotal",
  discount: "Discount",
  shipping: "Shipping",
  taxes: "Taxes",
  total: "Total",

  // payment
  payment: "Payment",
  paymentMethod: "Payment method",
  paymentDetails: "Payment details",
  paidAt: (amount: string, date: string) => `${amount} paid at ${date}`,

  // shipping
  delivery: "Delivery",
  shippingAddress: "Shipping Address",
  contact: "Contact",
  method: "Method",

  // help
  needHelp: "Need help?",
  contactUs: "Contact",
  returns: "Returns & Exchanges",

  // onboarding
  onboardingTitle: "Your test order was successfully created! 🎉",
  onboardingText: "You can now complete setting up your store in the admin.",
  onboardingButton: "Complete setup in admin",

  // transfer actions
  transferred: "Order transferred successfully!",
  transferDeclined: "Order transfer declined successfully!",
  acceptTransfer: "Accept transfer",
  declineTransfer: "Decline transfer",
}

const he: typeof en = {
  metaTitle: "ההזמנה התקבלה",
  metaDescription: "הרכישה בוצעה בהצלחה",

  thankYou: "תודה!",
  downloads: "ההורדות שלך",
  downloadsHint: (n: number, date: string) => `כל קישור עובד ${n} פעמים, עד ${date}.`,
  download: "הורדה",
  downloadsPending: "קישור ההורדה יופיע כאן אחרי שהתשלום יאושר. רעננו את הדף בעוד רגע.",
  placed: "ההזמנה התקבלה בהצלחה.",
  summary: "סיכום",

  sentTo: "שלחנו את פרטי אישור ההזמנה אל",
  orderDate: "תאריך הזמנה:",
  orderNumber: "מספר הזמנה:",
  orderStatus: "סטטוס הזמנה:",
  paymentStatus: "סטטוס תשלום:",
  status: (s: string) => heStatuses[s] ?? formatStatus(s),
  detailsTitle: "פרטי הזמנה",
  backToOverview: "חזרה להזמנות",

  orderSummary: "סיכום הזמנה",
  subtotal: "סכום ביניים",
  discount: "הנחה",
  shipping: "משלוח",
  taxes: "מיסים",
  total: 'סה"כ',

  payment: "תשלום",
  paymentMethod: "שיטת תשלום",
  paymentDetails: "פרטי תשלום",
  paidAt: (amount: string, date: string) => `${amount} שולמו ב-${date}`,

  delivery: "משלוח",
  shippingAddress: "כתובת למשלוח",
  contact: "פרטי קשר",
  method: "שיטת משלוח",

  needHelp: "צריכים עזרה?",
  contactUs: "יצירת קשר",
  returns: "החזרות והחלפות",

  onboardingTitle: "הזמנת הבדיקה נוצרה בהצלחה! 🎉",
  onboardingText: "עכשיו אפשר לסיים את הגדרת החנות בממשק הניהול.",
  onboardingButton: "סיום ההגדרה בממשק הניהול",

  transferred: "ההזמנה הועברה בהצלחה!",
  transferDeclined: "העברת ההזמנה נדחתה בהצלחה!",
  acceptTransfer: "אישור העברה",
  declineTransfer: "דחיית העברה",
}

export const orderTexts = (lang: StoreLang = "en") => (lang === "he" ? he : en)
