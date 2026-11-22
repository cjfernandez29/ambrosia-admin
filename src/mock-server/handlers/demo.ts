import { escribirDb, leerDb } from "../db";
import { olvidarContrasenas } from "../reglas/credenciales";
import { exigirRol } from "../reglas/permisos";
import { ESCENARIOS } from "../scenarios";

export const handlerDemo = {
  reiniciarDatos(): void {
    const db = leerDb();
    exigirRol(db, ["administrador"]);
    olvidarContrasenas();
    escribirDb(() => ({ ...ESCENARIOS[db.escenario](), sesion: db.sesion }));
  },
};
