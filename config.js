/* Edit these yourself. Used by index.html, order.html and 404.html.
   NEVER put a secret key in this file. Only the public "anon / publishable" key goes here. */
window.SITE = {
  brand: "Tapgild",                // the business name shown everywhere. Change it here and every page follows
  orderLink: "",                // optional: send every "Order" button to your own link instead of order.html
  domain: "tapgild.com",      // your real domain once you've bought it
  domainLive: false,          // change to true once you own the domain above AND it opens this website. Until then, tap links use the free github.io address
  demoShop: "Corner Barbers",   // example shop name shown on the phone
  demoPath: "cornerbarbers",    // example path shown in the address pill
  paymentLink: "",             // optional: a Stripe Payment Link (https://buy.stripe.com/...). Leave empty until your company bank + Stripe exist. See SETUP.md
  orderEmail: "",               // where order emails go, e.g. "hello@yourdomain.co.uk". Also shown if a tap link is unavailable.
  company: "",                  // footer line, e.g. "Tapgild Ltd · Registered in England and Wales, company number 12345678 · Registered office: ... · hello@..."

  /* Filament colours you can print in. stock:true = shown as available; stock:false = shown as "Coming soon" and can't be picked.
     Change these as your filament changes. Hex colours must look like #RRGGBB. */
  colours: [
    { name: "Black",  hex: "#141414", stock: true },
    { name: "White",  hex: "#F2F0EA", stock: true },
    { name: "Grey",   hex: "#8A8D91", stock: true },
    { name: "Yellow", hex: "#F2C230", stock: true },
    { name: "Orange", hex: "#E87A1E", stock: true },
    { name: "Red",    hex: "#C0281E", stock: true },
    { name: "Green",  hex: "#2A7A4B", stock: true },
    { name: "Blue",   hex: "#1F4E9E", stock: false },
    { name: "Purple", hex: "#6B3FA0", stock: false },
    { name: "Pink",   hex: "#E86FA0", stock: false }
  ],

  /* Back end (Supabase). Leave both empty and the site still works:
     the order page just shows a preview, and tap links show "This link isn't active". See SETUP.md. */
  adminMfa: false,              // admin sign-in needs only a password. Set true AND re-enable the authenticator rule in schema.sql (see SETUP.md) for password + authenticator code
  supabaseUrl: "https://spbimhhpyrtlgndrfqws.supabase.co",
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNwYmltaGhweXJ0bGduZHJmcXdzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4OTE3MDYsImV4cCI6MjExMzQ2NzcwNn0.Iix7BzTDwsYyBF7hmSrkeefbIDmCAI3vXmqAmMZHNAE"   // the public anon key (safe to be public)
};
