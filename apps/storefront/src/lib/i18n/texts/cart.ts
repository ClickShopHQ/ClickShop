/**
 * Cart texts + the shared common components (totals, line items, selects, inputs, modal, buttons).
 * English values are the template's original strings, unchanged.
 */
import type { StoreLang } from "../types"

const en = {
  // page + metadata
  metaTitle: "Cart",
  metaDescription: "View your cart",
  notFoundMetaDescription: "Something went wrong",
  notFoundTitle: "Page not found",
  notFoundText: "The cart you tried to access does not exist. Clear your cookies and try again.",
  notFoundLink: "Go to frontpage",

  // cart template
  cart: "Cart",
  emptyText: "You don't have anything in your cart. Let's change that, use the link below to start browsing our products.",
  exploreProducts: "Explore products",
  signInTitle: "Already have an account?",
  signInText: "Sign in for a better experience.",
  signIn: "Sign in",
  item: "Item",
  quantity: "Quantity",
  price: "Price",
  total: "Total",
  summary: "Summary",
  goToCheckout: "Go to checkout",
  crossSells: "Worth adding",
  crossSellsText: "Goes well with what is in your cart.",

  // shared common components
  subtotalExcl: "Subtotal (excl. shipping and taxes)",
  shipping: "Shipping",
  discount: "Discount",
  taxes: "Taxes",
  variant: "Variant:",
  original: "Original:",
  select: "Select...",
  close: "Close",
  showPassword: "Show password",
  hidePassword: "Hide password",
  loading: "Loading...",
}

const he: typeof en = {
  metaTitle: "עגלת קניות",
  metaDescription: "צפייה בעגלת הקניות",
  notFoundMetaDescription: "משהו השתבש",
  notFoundTitle: "הדף לא נמצא",
  notFoundText: "העגלה שניסית לפתוח לא קיימת. מחקו את העוגיות (cookies) ונסו שוב.",
  notFoundLink: "לדף הבית",

  cart: "עגלת קניות",
  emptyText: "העגלה ריקה. בואו נשנה את זה – הקישור למטה יוביל אתכם למוצרים שלנו.",
  exploreProducts: "המשך לקניות",
  signInTitle: "כבר יש לכם חשבון?",
  signInText: "התחברו לחוויית קנייה נוחה יותר.",
  signIn: "התחברות",
  item: "מוצר",
  quantity: "כמות",
  price: "מחיר",
  total: 'סה"כ',
  summary: "סיכום",
  goToCheckout: "מעבר לתשלום",
  crossSells: "שווה להוסיף",
  crossSellsText: "מתאים למה שכבר בעגלה.",

  subtotalExcl: "סכום ביניים (ללא משלוח ומיסים)",
  shipping: "משלוח",
  discount: "הנחה",
  taxes: "מיסים",
  variant: "אפשרות:",
  original: "מחיר מקורי:",
  select: "בחירה...",
  close: "סגירה",
  showPassword: "הצגת סיסמה",
  hidePassword: "הסתרת סיסמה",
  loading: "טוען...",
}

export const cartTexts = (lang: StoreLang = "en") => (lang === "he" ? he : en)
