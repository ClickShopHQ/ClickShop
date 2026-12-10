/**
 * Product page texts in the store's language. Server code picks the language (`getStoreLang`, from
 * `src/content/locale.json`) and passes it down; client components get it as a prop.
 */
import type { StoreLang } from "@lib/i18n/types"

export type ProductLang = StoreLang

const en = {
  productInfo: "Product Information",
  shippingReturns: "Shipping & Returns",
  material: "Material",
  origin: "Country of origin",
  type: "Type",
  weight: "Weight",
  grams: (w: number) => `${w} g`,
  dimensions: "Dimensions",
  dims: (l: number, w: number, h: number) => `${l}L x ${w}W x ${h}H`,
  fastDelivery: "Fast delivery",
  fastDeliveryText:
    "Your package will arrive in 3-5 business days at your pick up location or in the comfort of your home.",
  exchanges: "Simple exchanges",
  exchangesText: "Is the fit not quite right? No worries - we'll exchange your product for a new one.",
  returns: "Easy returns",
  returnsText:
    "Just return your product and we'll refund your money. No questions asked – we'll do our best to make sure your return is hassle-free.",
  inStock: "In stock",
  outOfStock: "Out of stock",
  selectVariant: "Select variant",
  selectOptions: "Select Options",
  addToCart: "Add to cart",
  close: "Close",
  related: "Related products",
  relatedText: "You might also want to check out these products.",
  priceFrom: "From ",
  priceOriginal: "Original: ",
}

const he: typeof en = {
  productInfo: "מידע על המוצר",
  shippingReturns: "משלוחים והחזרות",
  material: "חומר",
  origin: "ארץ ייצור",
  type: "סוג",
  weight: "משקל",
  grams: (w: number) => `${w} גרם`,
  dimensions: "מידות",
  dims: (l: number, w: number, h: number) => `${l} × ${w} × ${h}`,
  fastDelivery: "משלוח מהיר",
  fastDeliveryText: "החבילה תגיע תוך 3-5 ימי עסקים לנקודת האיסוף או עד הבית.",
  exchanges: "החלפה פשוטה",
  exchangesText: "המוצר לא בדיוק מתאים? אין בעיה – נחליף אותו במוצר חדש.",
  returns: "החזרה קלה",
  returnsText: "פשוט מחזירים את המוצר ואנחנו מחזירים את הכסף, בלי שאלות.",
  inStock: "במלאי",
  outOfStock: "אזל מהמלאי",
  selectVariant: "בחרו אפשרות",
  selectOptions: "בחירת אפשרויות",
  addToCart: "הוספה לסל",
  close: "סגירה",
  related: "מוצרים קשורים",
  relatedText: "אולי יעניינו אותך גם המוצרים האלה.",
  priceFrom: "החל מ-",
  priceOriginal: "במקום: ",
}

export const productTexts = (lang: ProductLang = "en") => (lang === "he" ? he : en)
