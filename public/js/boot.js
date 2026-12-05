/* Se carga en <head>: activa los estilos de animación solo cuando hay JavaScript (sin JS todo se ve igual). */
document.documentElement.classList.add('js');
if (location.hash.indexOf('#/') === 0) document.documentElement.classList.add('no-hero');
