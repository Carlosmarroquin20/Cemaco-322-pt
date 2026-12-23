import { EnlacesDeCemaco, resolverEnlace } from "./enlaces-de-cemaco";
import {
  IconoChatPie,
  IconoCorreoPie,
  IconoFacebook,
  IconoInstagram,
  IconoPinterest,
  IconoTelefonoPie,
  IconoTiendaPie,
  IconoTikTok,
  IconoWhatsappPie,
  IconoX,
  IconoYouTube,
  SelloEmpresaB,
  SelloOpiniones,
} from "./iconos-pie";
import estilos from "./pie-de-pagina.module.css";

const whatsapp = "https://api.whatsapp.com/send/?phone=%2B50224999990";

const contacto = [
  { texto: "Tiendas", destino: "/servicios/tiendas", icono: IconoTiendaPie },
  { texto: "tusamigos@cemaco.com", destino: "mailto:tusamigos@cemaco.com", icono: IconoCorreoPie },
  { texto: "Compra por WhatsApp", destino: whatsapp, icono: IconoWhatsappPie },
  { texto: "(502) 2499-9990", destino: "tel:+50224999990", icono: IconoTelefonoPie },
  { texto: "Chat en línea", destino: whatsapp, icono: IconoChatPie },
];

const servicios = {
  Instalaciones: "/instalaciones",
  Tiendas: "/servicios/tiendas",
  Privilegio: "/privilegio",
  "Servicio a empresas": "https://empresas.cemaco.com/",
  Bodas: "/registro-de-regalos/boda",
  Actividades: "/actividades",
};

const nuestrosValores = {
  Sostenibilidad: "/sostenibilidad",
  Garantía: "/servicios/garantia",
  "Sistema B": "/sostenibilidad",
};

const ventaEnLinea = {
  "Envíos y retiro en tienda": "/servicios/envios",
  Devoluciones: "/servicios/devoluciones",
  "Métodos de pago": "/metodos-de-pago",
  "Preguntas frecuentes": "/preguntas-frecuentes",
};

const grupoCemaco = {
  "Únete a nuestro equipo": "/trabajaencemaco",
  "Sobre nosotros": "/sostenibilidad",
  "Deseas ser proveedor": "/proveedores",
  Juguetón: "/jugueton",
  "Bebé Juguetón": "/bebe-jugueton",
};

const redes = [
  { nombre: "TikTok", destino: "https://www.tiktok.com/@cemacogt_oficial", icono: IconoTikTok },
  { nombre: "Facebook", destino: "https://www.facebook.com/cemacogt", icono: IconoFacebook },
  { nombre: "Instagram", destino: "https://www.instagram.com/cemacoguate/", icono: IconoInstagram },
  { nombre: "X", destino: "https://twitter.com/cemaco_gt", icono: IconoX },
  { nombre: "YouTube", destino: "https://www.youtube.com/user/cemacogt", icono: IconoYouTube },
  {
    nombre: "Pinterest",
    destino: "https://www.pinterest.com.mx/cemacoguatemala/_created/",
    icono: IconoPinterest,
  },
];

export function PieDePagina() {
  return (
    <footer className={estilos.pie}>
      <div className={estilos.franjaContacto}>
        <ul className={estilos.listaContacto}>
          {contacto.map(({ texto, destino, icono: Icono }) => (
            <li key={texto}>
              <a href={resolverEnlace(destino)} className={estilos.enlaceContacto}>
                <Icono className={estilos.iconoContacto} />
                <span>{texto}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <div className={estilos.cuerpo}>
        <div className={estilos.marca}>
          <p className={estilos.logo}>CEMACO</p>
          <p className={estilos.tituloRedes}>
            Mantengámonos <strong>en contacto</strong>
          </p>
          <ul className={estilos.listaRedes} aria-label="Redes sociales de Cemaco">
            {redes.map(({ nombre, destino, icono: Icono }) => (
              <li key={nombre}>
                <a href={destino} aria-label={nombre} title={nombre} className={estilos.iconoRed}>
                  <Icono />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className={estilos.gruposEnlaces}>
          <section className={estilos.grupo}>
            <h2>Servicios</h2>
            <EnlacesDeCemaco enlaces={servicios} />
          </section>

          <div className={estilos.columnaApilada}>
            <section className={estilos.grupo}>
              <h2>Nuestros valores</h2>
              <EnlacesDeCemaco enlaces={nuestrosValores} />
            </section>
            <section className={estilos.grupo}>
              <h2>Venta en línea</h2>
              <EnlacesDeCemaco enlaces={ventaEnLinea} />
            </section>
          </div>

          <section className={estilos.grupo}>
            <h2>Grupo Cemaco</h2>
            <EnlacesDeCemaco enlaces={grupoCemaco} />
          </section>
        </div>

        <div className={estilos.bloqueDerecho}>
          <div className={estilos.selloOpiniones}>
            <SelloOpiniones />
          </div>

          <div className={estilos.bloqueEmpresaB}>
            <SelloEmpresaB className={estilos.iconoEmpresaB} />
            <div className={estilos.textoEmpresaB}>
              <p className={estilos.tituloEmpresaB}>Somos una empresa B</p>
              <p className={estilos.descripcionEmpresaB}>
                Estamos orgullosos de ser reconocidos por los más altos estándares de sostenibilidad
                social y ambiental.
              </p>
              <a href={resolverEnlace("/sostenibilidad")} className={estilos.enlaceConoceMas}>
                Conoce más
              </a>
            </div>
          </div>

          <div className={estilos.legal}>
            <EnlacesDeCemaco
              enlaces={{
                Privacidad: "/privacidad-y-seguridad",
                "Términos y condiciones": "/terminos-y-condiciones",
              }}
            />
          </div>
        </div>
      </div>

      <div className={estilos.franjaAviso}>
        <p className={estilos.textoAviso}>
          <strong>Prueba técnica.</strong> Este no es el sitio oficial de Cemaco: varios enlaces
          llevan a cemaco.com.
        </p>
      </div>
    </footer>
  );
}
