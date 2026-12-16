/**
 * Checkout texts (checkout page, its steps, summary, payment buttons, free-shipping nudge) in the store's language.
 * Server: `checkoutTexts(getStoreLang())`. Client: `checkoutTexts(useStoreLang())`.
 * English values are the template's original strings, unchanged.
 */
import type { StoreLang } from "../types"

const en = {
  // page / layout
  metaTitle: "Checkout",
  notFoundMetaDescription: "Something went wrong",
  notFoundTitle: "Page not found",
  notFoundText: "The page you tried to access does not exist.",
  notFoundLink: "Go to frontpage",
  backToCart: "Back to shopping cart",
  back: "Back",

  // shared
  edit: "Edit",

  // addresses step
  shippingAddress: "Shipping Address",
  billingAddressHeading: "Billing address",
  billingAddress: "Billing Address",
  continueToDelivery: "Continue to delivery",
  contact: "Contact",
  billingSameAsDelivery: "Billing and delivery address are the same.",
  savedAddressesPrompt: (name: string | null | undefined) =>
    `Hi ${name}, do you want to use one of your saved addresses?`,
  chooseAddress: "Choose an address",
  firstName: "First name",
  lastName: "Last name",
  address: "Address",
  company: "Company",
  postalCode: "Postal code",
  city: "City",
  country: "Country",
  province: "State / Province",
  phone: "Phone",
  email: "Email",
  emailTitle: "Enter a valid email address.",
  billingSameAsShipping: "Billing address same as shipping address",

  // delivery step
  delivery: "Delivery",
  noDelivery: "Nothing in this order needs delivery.",
  shippingMethod: "Shipping method",
  shippingMethodHint: "How would you like you order delivered",
  pickUp: "Pick up your order",
  store: "Store",
  storeHint: "Choose a store near you",
  businessDays: "{days} business days",
  oneBusinessDay: "1 business day",
  continueToPayment: "Continue to payment",
  method: "Method",

  // payment step
  payment: "Payment",
  paymentMethod: "Payment method",
  giftCard: "Gift card",
  enterPaymentDetails: "Enter payment details",
  continueToReview: "Continue to review",
  paymentDetails: "Payment details",
  anotherStep: "Another step will appear",
  enterYourPaymentDetails: "Enter your payment details:",
  couldNotLoadPaymentMethods: "Could not load the payment methods.",
  attention: "Attention:",
  testingOnly: " For testing purposes only.",
  /** A payment provider's title from `lib/constants` (English), shown in this language. */
  paymentTitle: (title: string) => title,

  // review step
  review: "Review",
  reviewConsent: (store: string) =>
    `By clicking the Place Order button, you confirm that you have read, understand and accept our Terms of Use, Terms of Sale and Returns Policy and acknowledge that you have read ${store}'s Privacy Policy.`,
  placeOrder: "Place order",
  selectPaymentMethod: "Select a payment method",
  couldNotProcessPayment: "Could not process the payment. Please try again.",
  adyenKeyMissing:
    "Adyen client key is missing. Set the NEXT_PUBLIC_ADYEN_CLIENT_KEY environment variable.",
  // back from a provider's own payment page without a confirmed payment
  paymentFailed: "The payment did not go through. No money was taken. Please try again or use another card.",
  paymentCancelled: "The payment was cancelled. You can try again.",
  paymentNotConfirmed:
    "We could not confirm the payment yet. If money was taken, the order will be confirmed by email in a few minutes; otherwise please try again.",
  // hosted payment page (ClickShop payments connector)
  securePaymentContinue: "Continue to secure payment",
  securePaymentHint: "You will be taken to a secure payment page to pay, then brought back here.",
  paymentsUnavailable: "Card payments are unavailable right now. Please try again later or choose another payment method.",

  // summary / discount code
  inYourCart: "In your Cart",
  addPromotionCodes: "Add Promotion Code(s)",
  promoNotApplied: "This code can't be used on this cart.",
  promoNeedsEmail: "This code is once per customer. Fill in your email at checkout, then add the code.",
  apply: "Apply",
  promotionsApplied: "Promotion(s) applied:",
  removeDiscount: "Remove discount code from order",

  // free-shipping nudge
  freeShippingUnlocked: "Free Shipping unlocked!",
  unlockFreeShipping: "Unlock Free Shipping",
  only: "Only",
  away: "away",
  close: "Close",
  viewCart: "View cart",
  viewProducts: "View products",
}

const HE_PAYMENT_TITLES: Record<string, string> = {
  "Credit card": "כרטיס אשראי",
  "Manual Payment": "תשלום ידני",
  "Card, Apple Pay, or Google Pay": "כרטיס אשראי, Apple Pay או Google Pay",
}

const he: typeof en = {
  metaTitle: "קופה",
  notFoundMetaDescription: "משהו השתבש",
  notFoundTitle: "הדף לא נמצא",
  notFoundText: "הדף שניסית להגיע אליו לא קיים.",
  notFoundLink: "לדף הבית",
  backToCart: "חזרה לסל הקניות",
  back: "חזרה",

  edit: "עריכה",

  shippingAddress: "כתובת למשלוח",
  billingAddressHeading: "כתובת לחיוב",
  billingAddress: "כתובת לחיוב",
  continueToDelivery: "המשך למשלוח",
  contact: "פרטי קשר",
  billingSameAsDelivery: "כתובת החיוב זהה לכתובת המשלוח.",
  savedAddressesPrompt: (name) => `שלום ${name}, רוצה להשתמש באחת מהכתובות השמורות שלך?`,
  chooseAddress: "בחירת כתובת",
  firstName: "שם פרטי",
  lastName: "שם משפחה",
  address: "כתובת",
  company: "חברה",
  postalCode: "מיקוד",
  city: "עיר",
  country: "מדינה",
  province: "מחוז / אזור",
  phone: "טלפון",
  email: "אימייל",
  emailTitle: "יש להזין כתובת אימייל תקינה.",
  billingSameAsShipping: "כתובת החיוב זהה לכתובת המשלוח",

  delivery: "משלוח",
  noDelivery: "אין בהזמנה הזו מוצרים למשלוח.",
  shippingMethod: "שיטת משלוח",
  shippingMethodHint: "איך תרצו לקבל את ההזמנה?",
  pickUp: "איסוף עצמי",
  store: "חנות",
  storeHint: "בחרו חנות קרובה אליכם",
  businessDays: "{days} ימי עסקים",
  oneBusinessDay: "יום עסקים אחד",
  continueToPayment: "המשך לתשלום",
  method: "שיטה",

  payment: "תשלום",
  paymentMethod: "אמצעי תשלום",
  giftCard: "כרטיס מתנה",
  enterPaymentDetails: "הזנת פרטי תשלום",
  continueToReview: "המשך לסיכום",
  paymentDetails: "פרטי תשלום",
  anotherStep: "יופיע שלב נוסף",
  enterYourPaymentDetails: "הזינו את פרטי התשלום:",
  couldNotLoadPaymentMethods: "לא ניתן לטעון את אמצעי התשלום.",
  attention: "שימו לב:",
  testingOnly: " לבדיקות בלבד.",
  paymentTitle: (title) => HE_PAYMENT_TITLES[title] ?? title,

  review: "סיכום",
  reviewConsent: (store) =>
    `בלחיצה על כפתור "ביצוע הזמנה" את/ה מאשר/ת שקראת, הבנת וקיבלת את תנאי השימוש, תנאי המכירה ומדיניות ההחזרות שלנו, וכי קראת את מדיניות הפרטיות של ${store}.`,
  placeOrder: "ביצוע הזמנה",
  selectPaymentMethod: "בחרו אמצעי תשלום",
  couldNotProcessPayment: "לא ניתן לעבד את התשלום. נסו שוב.",
  adyenKeyMissing: en.adyenKeyMissing,
  paymentFailed: "התשלום לא עבר. לא חויב כסף. נסו שוב או השתמשו בכרטיס אחר.",
  paymentCancelled: "התשלום בוטל. אפשר לנסות שוב.",
  paymentNotConfirmed:
    "עדיין לא הצלחנו לאשר את התשלום. אם חויב כסף, ההזמנה תאושר במייל בעוד כמה דקות; אחרת נסו שוב.",
  securePaymentContinue: "המשך לתשלום מאובטח",
  securePaymentHint: "תועברו לדף תשלום מאובטח, ואחרי התשלום תחזרו לכאן.",
  paymentsUnavailable: "תשלום בכרטיס אינו זמין כרגע. נסו שוב מאוחר יותר או בחרו אמצעי תשלום אחר.",

  inYourCart: "בסל שלך",
  addPromotionCodes: "הוספת קוד קופון",
  promoNotApplied: "אי אפשר להשתמש בקוד הזה בעגלה הזו.",
  promoNeedsEmail: "הקוד הזה הוא פעם אחת ללקוח. מלאו את האימייל בקופה ואז הוסיפו את הקוד.",
  apply: "החלה",
  promotionsApplied: "קופונים שהוחלו:",
  removeDiscount: "הסרת קוד הקופון מההזמנה",

  freeShippingUnlocked: "קיבלת משלוח חינם!",
  unlockFreeShipping: "משלוח חינם",
  only: "חסרים עוד",
  away: "",
  close: "סגירה",
  viewCart: "לסל הקניות",
  viewProducts: "לכל המוצרים",
}

export const checkoutTexts = (lang: StoreLang = "en") => (lang === "he" ? he : en)
