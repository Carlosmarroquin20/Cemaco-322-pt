# 0017. Usuarios del panel

Estado: aceptada (diciembre de 2026)

## Contexto

Las cuentas del panel solo salían de las variables de entorno: un Administrador y, si se quería, un Colaborador. Sumar a
otra persona exigía tocar la base, y no había forma de quitarle el acceso a quien ya no trabaja en la tienda.

## Decisión

- **El primer Administrador sigue saliendo de las variables de entorno.** Alguien tiene que poder entrar sin que existan
  claves por defecto.
- **El Administrador crea y suspende Colaboradores desde el panel.** A otro Administrador no se le crea ni se le suspende
  ahí: así nadie se deja fuera a sí mismo ni deja al sistema sin quien lo administre.
- **Suspender es un bloqueo sin fecha de fin.** Se usa el mismo campo de Identity que bloquea tras cinco fallos, así que
  entrar no necesitó otra regla: el rechazo ya tiene el mismo mensaje y tarda lo mismo.
- **El efecto es inmediato.** Al suspender cambia el sello de la cuenta, que ya se revisa en cada petición, y las sesiones
  abiertas dejan de servir. Reactivar no las revive.
- **Nadie se elimina.** Los pedidos, los reclamos y el historial dicen quién hizo cada cosa.
- **Crear, suspender y reactivar quedan en el historial,** en la misma transacción.
- **Cada quien puede cambiar su contraseña.** Se pide la actual, los fallos cuentan para el bloqueo y se cierran las
  sesiones en otros equipos.

## Alternativas

- **Una columna "Suspendido":** se lee mejor en la base, pero hay que recordar revisarla al entrar, sin cambiar el mensaje
  ni el tiempo de respuesta.
- **Invitar por correo para que cada quien elija su contraseña:** es lo mejor en producción, porque nadie más la conoce.
  El sistema no envía correos.
- **Obligar a cambiar la contraseña al entrar:** evita que el Administrador la siga conociendo, pero exige revisar ese
  estado en todas las rutas del panel.

## Consecuencias

- **El Administrador conoce la contraseña inicial** hasta que la persona la cambie. Mientras tanto podría entrar en su
  nombre.
- **Una contraseña olvidada no se recupera.** Se suspende esa cuenta y se crea otra con un correo distinto.
- **Otro Administrador solo se agrega directamente en la base.**
