/* Janela de abertura (splash.html): põe o tema salvo. A janela principal fica escondida até o app
   chamar `finish_loading`, que a mostra e fecha esta. */
(function () {
  var saved = null;
  try {
    saved = localStorage.getItem("libretto.theme");
  } catch (e) {}
  var dark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute("data-splash", dark ? "dark" : "light");
})();
