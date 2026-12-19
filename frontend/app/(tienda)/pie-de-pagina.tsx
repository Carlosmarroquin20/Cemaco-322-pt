import { EnlacesDeCemaco } from "./enlaces-de-cemaco";
import estilos from "./pie-de-pagina.module.css";

const whatsapp = "https://api.whatsapp.com/send/?phone=%2B50224999990";

const columnas = {
  Servicios: {
    Instalaciones: "/instalaciones",
    Tiendas: "/tiendas",
    Privilegio: "/privilegio",
    "Servicio a empresas": "https://empresas.cemaco.com/",
    Bodas: "/registro-de-regalos/boda",
    Actividades: "/actividades",
  },
  "Nuestros valores": {
    Sostenibilidad: "/sostenibilidad",
    "Garantía total": "/garantia-total",
    "Sistema B": "/sostenibilidad",
  },
  "Venta en línea": {
    "Retirar en tienda": "/autoservicio",
    "Métodos de pago": "/metodos-de-pago",
    "Preguntas frecuentes": "/preguntas-frecuentes",
  },
  "Grupo Cemaco": {
    "Únete a nuestro equipo": "/trabajaencemaco",
    "Sobre nosotros": "/sostenibilidad",
    "Deseas ser proveedor": "/proveedores",
    Juguetón: "/jugueton",
    "Bebé Juguetón": "/bebe-jugueton",
  },
  "Mantengámonos en contacto": {
    TikTok: "https://www.tiktok.com/@cemacogt_oficial",
    Facebook: "https://www.facebook.com/cemacogt",
    Instagram: "https://www.instagram.com/cemacoguate/",
    X: "https://twitter.com/cemaco_gt",
    YouTube: "https://www.youtube.com/user/cemacogt",
    Pinterest: "https://www.pinterest.com.mx/cemacoguatemala/_created/",
  },
};

export function PieDePagina() {
  return (
    <footer className={estilos.pie}>
      <div className={estilos.contacto}>
        <EnlacesDeCemaco
          enlaces={{
            Tiendas: "/tiendas",
            "tusamigos@cemaco.com": "mailto:tusamigos@cemaco.com",
            "Compra por WhatsApp": whatsapp,
            "(502) 2499-9990": "tel:+50224999990",
            "Chat en línea": whatsapp,
          }}
        />
      </div>
      <div className={estilos.columnas}>
        {Object.entries(columnas).map(([titulo, enlaces]) => (
          <section key={titulo}>
            <h2>{titulo}</h2>
            <EnlacesDeCemaco enlaces={enlaces} />
          </section>
        ))}
      </div>
      <div className={estilos.legal}>
        <EnlacesDeCemaco
          enlaces={{
            Privacidad: "/privacidad-y-seguridad",
            "Términos y condiciones": "/terminos-y-condiciones",
          }}
        />
        <p>
          Prueba técnica. Este no es el sitio oficial de Cemaco: los enlaces llevan a cemaco.com.
        </p>
      </div>
    </footer>
  );
}
