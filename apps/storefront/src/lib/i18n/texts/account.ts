/**
 * Account texts (login, register, password reset, email verification, account pages, addresses, orders,
 * order transfer) in the store's language. Server: `accountTexts(getStoreLang())`; client:
 * `accountTexts(useStoreLang())`. English values are the template's original strings, unchanged.
 */
import type { StoreLang } from "../types"

const en = {
  // metadata
  metaSignInTitle: "Sign in",
  metaSignInDescription: (store: string) => `Sign in to your ${store} account.`,
  metaAccountTitle: "Account",
  metaAccountDescription: "Overview of your account activity.",
  metaProfileTitle: "Profile",
  metaProfileDescription: (store: string) => `View and edit your ${store} profile.`,
  metaOrdersTitle: "Orders",
  metaOrdersDescription: "Overview of your previous orders.",
  metaAddressesTitle: "Addresses",
  metaAddressesDescription: "View your addresses",
  metaOrderTitle: (displayId?: string | number) => `Order #${displayId}`,
  metaOrderDescription: "View your order",
  metaResetTitle: "Choose a new password",
  metaResetDescription: "Set a new password for your account.",
  metaVerifyTitle: "Verify your email",
  metaVerifyDescription: "Verify your email address to complete your registration.",

  // common form labels
  email: "Email",
  emailIsLogin: "This is the email you sign in with. To change it, contact the store.",
  password: "Password",
  firstName: "First name",
  lastName: "Last name",
  phone: "Phone",
  company: "Company",
  address: "Address",
  address2: "Apartment, suite, etc.",
  postalCode: "Postal code",
  city: "City",
  province: "Province",
  provinceState: "Province / State",
  name: "Name",
  billingAddress: "Billing address",
  cancel: "Cancel",
  edit: "Edit",
  save: "Save",
  saveChanges: "Save changes",
  signIn: "Sign in",

  // login
  welcomeBack: "Welcome back",
  signInIntro: "Sign in to access an enhanced shopping experience.",
  verificationSentLogin: "Please verify your email, then sign in.",
  verificationSentPrefix: "We sent a verification link to ",
  validEmailTitle: "Enter a valid email address.",
  forgotPassword: "Forgot your password?",
  notMember: "Not a member?",
  joinUs: "Join us",

  // register
  becomeMember: (store: string) => `Become a ${store} Member`,
  registerIntro: (store: string) =>
    `Create your ${store} Member profile, and get access to an enhanced shopping experience.`,
  verificationSentRegister: "Please check your inbox to verify your email, then sign in.",
  agreePrefix: (store: string) => `By creating an account, you agree to ${store}'s`,
  privacyPolicy: "Privacy Policy",
  and: "and",
  termsOfUse: "Terms of Use",
  join: "Join",
  alreadyMember: "Already a member?",

  // forgot / reset password
  resetYourPassword: "Reset your password",
  resetSentPrefix: "If ",
  resetSentSuffix: " has an account, we sent it a link to choose a new password.",
  forgotIntro: "Enter your email and we will send you a link to choose a new password.",
  sendResetLink: "Send reset link",
  backToSignIn: "Back to sign in",
  passwordChanged: "Password changed",
  signInWithNew: "You can sign in with your new password now.",
  chooseNewPassword: "Choose a new password",
  newPassword: "New password",
  repeatNewPassword: "Repeat the new password",
  saveNewPassword: "Save new password",

  // verify account
  emailVerification: "Email verification",
  verifying: "Verifying your email...",
  verified: "Your email is verified. You can now sign in to your account.",
  goToSignIn: "Go to sign in",
  verifyInvalid:
    "This verification link is invalid or has expired. Sign in to receive a new verification email.",

  // account layout + nav
  gotQuestions: "Got questions?",
  faqText: "You can find frequently asked questions and answers on our customer service page.",
  customerService: "Customer Service",
  account: "Account",
  hello: (name?: string | null) => `Hello ${name ?? ""}`,
  overview: "Overview",
  profile: "Profile",
  addresses: "Addresses",
  orders: "Orders",
  logOut: "Log out",

  // overview
  signedInAs: "Signed in as:",
  completed: "Completed",
  saved: "Saved",
  recentOrders: "Recent orders",
  datePlaced: "Date placed",
  orderNumber: "Order number",
  totalAmount: "Total amount",
  goToOrder: (displayId: string | number) => `Go to order #${displayId}`,
  noRecentOrders: "No recent orders",

  // profile
  profileIntro:
    "View and update your name, phone number and billing address. To change your password, use \"Forgot your password?\" on the sign-in page.",
  passwordHidden: "The password is not shown for security reasons",
  oldPassword: "Old password",
  confirmPassword: "Confirm password",
  noBillingAddress: "No billing address",
  updatedSuccessfully: (label: string) => `${label} updated succesfully`,
  genericError: "An error occurred, please try again",

  // addresses
  shippingAddresses: "Shipping Addresses",
  addressesIntro:
    "View and update your shipping addresses, you can add as many as you like. Saving your addresses will make them available during checkout.",
  newAddress: "New address",
  addAddress: "Add address",
  editAddress: "Edit address",
  remove: "Remove",

  // orders
  ordersIntro:
    "View your previous orders and their status. You can also create returns or exchanges for your orders if needed.",
  items: (n: number) => `${n} ${n > 1 ? "items" : "item"}`,
  more: "more",
  seeDetails: "See details",
  nothingToSee: "Nothing to see here",
  noOrdersYet: "You don't have any orders yet, let us change that :)",
  continueShopping: "Continue shopping",
  earlierOrders: "Earlier orders",
  earlierOrdersIntro: "Orders you placed in our previous online store.",

  // order transfer
  orderTransfers: "Order transfers",
  cantFindOrder: "Can't find the order you are looking for?",
  connectOrder: "Connect an order to your account.",
  orderIdPlaceholder: "Order ID",
  requestTransfer: "Request transfer",
  transferRequested: (id?: string) => `Transfer for order ${id ?? ""} requested`,
  transferEmailSent: (email?: string | null) => `Transfer request email sent to ${email ?? ""}`,
  transferRequestTitle: (id: string) => `Transfer request for order ${id}`,
  transferRequestText: (id: string) =>
    `You've received a request to transfer ownership of your order (${id}). If you agree to this request, you can approve the transfer by clicking the button below.`,
  transferAcceptText:
    "If you accept, the new owner will take over all responsibilities and permissions associated with this order.",
  transferIgnoreText:
    "If you do not recognize this request or wish to retain ownership, no further action is required.",
  transferAccepted: "Order transfered!",
  transferAcceptedText: (id: string) => `Order ${id} has been successfully transfered to the new owner.`,
  transferAcceptError: "There was an error accepting the transfer. Please try again.",
  transferDeclined: "Order transfer declined!",
  transferDeclinedText: (id: string) => `Transfer of order ${id} has been successfully declined.`,
  transferDeclineError: "There was an error declining the transfer. Please try again.",
  errorMessage: (error: string) => `Error message: ${error}`,

  // server-action errors (lib/data/customer.ts, lib/data/orders.ts)
  errLoginUnsupported: "This login method isn't supported by the storefront.",
  errAuthSteps: "Authentication requires additional steps that aren't supported.",
  errAddressIdRequired: "Address ID is required",
  errEnterEmail: "Enter your email address.",
  errResetIncomplete: "This reset link is not complete. Ask for a new one.",
  errPasswordShort: "Use at least 8 characters.",
  errPasswordsDiffer: "The two passwords are not the same.",
  errResetExpired: "This reset link has expired or was already used. Ask for a new one.",
  errOrderIdRequired: "Order ID is required",
  // Known Medusa auth messages → a plain sentence (the raw one read "Error: Invalid email or password").
  errInvalidLogin: "Wrong email or password." as string | null,
  errIdentityExists: "An account with this email already exists." as string | null,
}

const he: typeof en = {
  metaSignInTitle: "התחברות",
  metaSignInDescription: (store: string) => `התחברות לחשבון שלך ב-${store}.`,
  metaAccountTitle: "החשבון שלי",
  metaAccountDescription: "סקירה של הפעילות בחשבון.",
  metaProfileTitle: "פרופיל",
  metaProfileDescription: (store: string) => `צפייה ועריכה של הפרופיל שלך ב-${store}.`,
  metaOrdersTitle: "הזמנות",
  metaOrdersDescription: "סקירה של ההזמנות הקודמות שלך.",
  metaAddressesTitle: "כתובות",
  metaAddressesDescription: "צפייה בכתובות שלך",
  metaOrderTitle: (displayId?: string | number) => `הזמנה #${displayId}`,
  metaOrderDescription: "צפייה בהזמנה",
  metaResetTitle: "בחירת סיסמה חדשה",
  metaResetDescription: "הגדרת סיסמה חדשה לחשבון.",
  metaVerifyTitle: "אימות כתובת האימייל",
  metaVerifyDescription: "אימות כתובת האימייל להשלמת ההרשמה.",

  email: "אימייל",
  emailIsLogin: "זה האימייל שאיתו מתחברים. כדי לשנות אותו, צרו קשר עם החנות.",
  password: "סיסמה",
  firstName: "שם פרטי",
  lastName: "שם משפחה",
  phone: "טלפון",
  company: "חברה",
  address: "כתובת",
  address2: "דירה, כניסה וכו'",
  postalCode: "מיקוד",
  city: "עיר",
  province: "מחוז",
  provinceState: "מחוז / מדינה",
  name: "שם",
  billingAddress: "כתובת לחיוב",
  cancel: "ביטול",
  edit: "עריכה",
  save: "שמירה",
  saveChanges: "שמירת שינויים",
  signIn: "התחברות",

  welcomeBack: "ברוכים השבים",
  signInIntro: "התחברות לחוויית קנייה משופרת.",
  verificationSentLogin: "יש לאמת את כתובת האימייל ואז להתחבר.",
  verificationSentPrefix: "שלחנו קישור אימות אל ",
  validEmailTitle: "יש להזין כתובת אימייל תקינה.",
  forgotPassword: "שכחת סיסמה?",
  notMember: "עדיין אין לך חשבון?",
  joinUs: "להרשמה",

  becomeMember: (store: string) => `הצטרפות ל-${store}`,
  registerIntro: (store: string) => `פתיחת חשבון ב-${store} לחוויית קנייה משופרת.`,
  verificationSentRegister: "יש לבדוק את תיבת הדואר, לאמת את כתובת האימייל ואז להתחבר.",
  agreePrefix: (store: string) => `יצירת החשבון ב-${store} מהווה אישור של`,
  privacyPolicy: "מדיניות הפרטיות",
  and: "ושל",
  termsOfUse: "תנאי השימוש",
  join: "הרשמה",
  alreadyMember: "כבר יש לך חשבון?",

  resetYourPassword: "איפוס סיסמה",
  resetSentPrefix: "אם לכתובת ",
  resetSentSuffix: " יש חשבון, שלחנו אליה קישור לבחירת סיסמה חדשה.",
  forgotIntro: "יש להזין את כתובת האימייל ונשלח קישור לבחירת סיסמה חדשה.",
  sendResetLink: "שליחת קישור לאיפוס",
  backToSignIn: "חזרה להתחברות",
  passwordChanged: "הסיסמה שונתה",
  signInWithNew: "אפשר להתחבר עכשיו עם הסיסמה החדשה.",
  chooseNewPassword: "בחירת סיסמה חדשה",
  newPassword: "סיסמה חדשה",
  repeatNewPassword: "אימות הסיסמה החדשה",
  saveNewPassword: "שמירת הסיסמה החדשה",

  emailVerification: "אימות כתובת האימייל",
  verifying: "מאמתים את כתובת האימייל...",
  verified: "כתובת האימייל אומתה. אפשר להתחבר עכשיו לחשבון.",
  goToSignIn: "להתחברות",
  verifyInvalid: "קישור האימות אינו תקין או שפג תוקפו. אפשר להתחבר כדי לקבל אימייל אימות חדש.",

  gotQuestions: "יש שאלות?",
  faqText: "שאלות נפוצות ותשובות אפשר למצוא בעמוד שירות הלקוחות.",
  customerService: "שירות לקוחות",
  account: "החשבון שלי",
  hello: (name?: string | null) => (name ? `שלום ${name}` : "שלום"),
  overview: "סקירה",
  profile: "פרופיל",
  addresses: "כתובות",
  orders: "הזמנות",
  logOut: "התנתקות",

  signedInAs: "מחובר/ת בתור:",
  completed: "הושלם",
  saved: "שמורות",
  recentOrders: "הזמנות אחרונות",
  datePlaced: "תאריך",
  orderNumber: "מספר הזמנה",
  totalAmount: "סכום כולל",
  goToOrder: (displayId: string | number) => `מעבר להזמנה #${displayId}`,
  noRecentOrders: "אין הזמנות אחרונות",

  profileIntro:
    "צפייה ועדכון של השם, הטלפון והכתובת לחיוב. כדי לשנות סיסמה, לחצו על \"שכחת סיסמה?\" בדף ההתחברות.",
  passwordHidden: "הסיסמה לא מוצגת מטעמי אבטחה",
  oldPassword: "סיסמה נוכחית",
  confirmPassword: "אימות סיסמה",
  noBillingAddress: "אין כתובת לחיוב",
  updatedSuccessfully: (label: string) => `${label}: השינויים נשמרו בהצלחה`,
  genericError: "אירעה שגיאה, אפשר לנסות שוב",

  shippingAddresses: "כתובות למשלוח",
  addressesIntro:
    "צפייה ועדכון של כתובות המשלוח. אפשר להוסיף כמה כתובות שרוצים, והן יהיו זמינות בקופה.",
  newAddress: "כתובת חדשה",
  addAddress: "הוספת כתובת",
  editAddress: "עריכת כתובת",
  remove: "הסרה",

  ordersIntro: "צפייה בהזמנות הקודמות ובסטטוס שלהן. אפשר גם ליצור החזרה או החלפה במידת הצורך.",
  items: (n: number) => (n === 1 ? "פריט אחד" : `${n} פריטים`),
  more: "נוספים",
  seeDetails: "פרטי הזמנה",
  nothingToSee: "אין כאן עדיין כלום",
  noOrdersYet: "עדיין אין לך הזמנות, בואו נשנה את זה :)",
  continueShopping: "להמשך קנייה",
  earlierOrders: "הזמנות קודמות",
  earlierOrdersIntro: "הזמנות שבוצעו בחנות המקוונת הקודמת שלנו.",

  orderTransfers: "העברת הזמנות",
  cantFindOrder: "לא מוצאים את ההזמנה שחיפשת?",
  connectOrder: "אפשר לשייך הזמנה לחשבון שלך.",
  orderIdPlaceholder: "מספר הזמנה",
  requestTransfer: "בקשת העברה",
  transferRequested: (id?: string) => `נשלחה בקשה להעברת הזמנה ${id ?? ""}`,
  transferEmailSent: (email?: string | null) => `אימייל עם בקשת ההעברה נשלח אל ${email ?? ""}`,
  transferRequestTitle: (id: string) => `בקשה להעברת הזמנה ${id}`,
  transferRequestText: (id: string) =>
    `התקבלה בקשה להעביר את הבעלות על ההזמנה שלך (${id}). אם בקשה זו מקובלת עליך, אפשר לאשר את ההעברה בלחיצה על הכפתור למטה.`,
  transferAcceptText: "באישור ההעברה, הבעלים החדשים יקבלו את כל האחריות וההרשאות של הזמנה זו.",
  transferIgnoreText: "אם הבקשה לא מוכרת לך או שברצונך לשמור על הבעלות, אין צורך לעשות דבר.",
  transferAccepted: "ההזמנה הועברה!",
  transferAcceptedText: (id: string) => `הזמנה ${id} הועברה בהצלחה לבעלים החדשים.`,
  transferAcceptError: "אירעה שגיאה באישור ההעברה. אפשר לנסות שוב.",
  transferDeclined: "העברת ההזמנה נדחתה!",
  transferDeclinedText: (id: string) => `העברת הזמנה ${id} נדחתה בהצלחה.`,
  transferDeclineError: "אירעה שגיאה בדחיית ההעברה. אפשר לנסות שוב.",
  errorMessage: (error: string) => `הודעת שגיאה: ${error}`,

  errLoginUnsupported: "שיטת ההתחברות הזו לא נתמכת בחנות.",
  errAuthSteps: "ההתחברות דורשת שלבים נוספים שאינם נתמכים.",
  errAddressIdRequired: "חסר מזהה כתובת",
  errEnterEmail: "יש להזין כתובת אימייל.",
  errResetIncomplete: "קישור האיפוס לא שלם. אפשר לבקש קישור חדש.",
  errPasswordShort: "הסיסמה צריכה להכיל לפחות 8 תווים.",
  errPasswordsDiffer: "שתי הסיסמאות אינן זהות.",
  errResetExpired: "פג תוקפו של קישור האיפוס או שכבר נעשה בו שימוש. אפשר לבקש קישור חדש.",
  errOrderIdRequired: "יש להזין מספר הזמנה",
  errInvalidLogin: "האימייל או הסיסמה שגויים.",
  errIdentityExists: "כבר קיים חשבון עם כתובת האימייל הזו.",
}

export const accountTexts = (lang: StoreLang = "en") => (lang === "he" ? he : en)

/**
 * Maps a raw Medusa auth error (already `String(error)`) to the store's language when it is one we know.
 * Unknown messages come back as Medusa wrote them, minus the leading "Error: ".
 */
export const translateAuthError = (raw: string, lang: StoreLang = "en"): string => {
  const t = accountTexts(lang)
  if (t.errInvalidLogin && /invalid email or password/i.test(raw)) return t.errInvalidLogin
  if (t.errIdentityExists && /identity with email already exists/i.test(raw)) return t.errIdentityExists
  // anything else: Medusa's own words, without the "Error: " a stringified error starts with
  return raw.replace(/^(?:Fetch)?Error:\s*/i, "")
}
