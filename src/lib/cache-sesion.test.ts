import { beforeEach, describe, expect, it } from "vitest";
import { borrarCachesSesion, escribirCacheSesion, leerCacheSesion } from "./cache-sesion";

const HORA = 60 * 60 * 1000;

beforeEach(() => sessionStorage.clear());

describe("cache de sesión", () => {
  it("devuelve lo guardado al mismo usuario", () => {
    escribirCacheSesion("estados", "u1", [{ id: 1 }]);
    expect(leerCacheSesion("estados", "u1", HORA)).toEqual([{ id: 1 }]);
  });

  it("no le sirve a otro usuario lo que guardó el anterior", () => {
    escribirCacheSesion("estados", "u1", [{ id: 1 }]);
    expect(leerCacheSesion("estados", "u2", HORA)).toBeNull();
  });

  it("no guarda listas vacías (pueden venir de una cuenta sin acceso)", () => {
    escribirCacheSesion("estados", "u1", []);
    expect(sessionStorage.getItem("cache:estados")).toBeNull();
  });

  it("ignora una lista vacía guardada por una versión anterior", () => {
    sessionStorage.setItem("cache:recursos", JSON.stringify({ t: Date.now(), u: "u1", v: [] }));
    expect(leerCacheSesion("recursos", "u1", HORA)).toBeNull();
  });

  it("vence pasado el tiempo indicado", () => {
    sessionStorage.setItem(
      "cache:estados",
      JSON.stringify({ t: Date.now() - 2 * HORA, u: "u1", v: [{ id: 1 }] }),
    );
    expect(leerCacheSesion("estados", "u1", HORA)).toBeNull();
  });

  it("al borrar quita solo las claves de caché", () => {
    escribirCacheSesion("estados", "u1", [{ id: 1 }]);
    sessionStorage.setItem("cache:docurls:v1", "{}");
    sessionStorage.setItem("otra-cosa", "y");
    borrarCachesSesion();
    expect(sessionStorage.getItem("cache:estados")).toBeNull();
    expect(sessionStorage.getItem("cache:docurls:v1")).toBeNull();
    expect(sessionStorage.getItem("otra-cosa")).toBe("y");
  });
});
