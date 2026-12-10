export const THEME_KEY = "tema";

/** Script que corre antes de pintar la página: aplica el tema guardado (evita el destello oscuro). */
export const themeInitScript = `try{if(localStorage.getItem("${THEME_KEY}")==="light")document.documentElement.dataset.theme="light"}catch(e){}`;
