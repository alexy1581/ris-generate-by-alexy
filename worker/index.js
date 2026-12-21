// Etapa posterior: intermediario HTTP para consultar fuentes OJS.
// No desplegar como servicio funcional hasta implementar controles de seguridad.
export default {
  async fetch(request) {
    return new Response(
      JSON.stringify({
        ok: false,
        message: "El intermediario OJS se implementará en una etapa posterior."
      }),
      {
        status: 501,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "access-control-allow-origin": "*"
        }
      }
    );
  }
};
