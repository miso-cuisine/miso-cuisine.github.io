/* MISO : réglages simples.
   On peut changer les valeurs ci-dessous sans toucher au reste de l'appli.
   Après une modification : augmenter VERSION dans sw.js (ex. miso-v20 -> miso-v21). */
const REGLAGES={
  // Relais Cloudflare (gratuit) : import par adresse, photos des recettes, idées Gemini
  relais:'https://miso-relais.g-laveau.workers.dev/',
  // Photos du catalogue téléchargées en même temps (4 = bon compromis)
  photosEnMemeTemps:4,
  // Photos des recettes : largeur en pixels et poids maximal (octets) gardés sur le téléphone
  photoLargeur:480, photoPoidsMax:60000,
  // Partage en famille : projet Firebase « miso-famille » (ces valeurs ne sont pas secrètes)
  firebase:{apiKey:"AIzaSyBJuXukgggKGw_XS4AzOSKcFKzrQ3A52JQ",authDomain:"miso-famille.firebaseapp.com",projectId:"miso-famille",storageBucket:"miso-famille.firebasestorage.app",messagingSenderId:"1073960831341",appId:"1:1073960831341:web:a296d197654953b1a9b264"},
};
