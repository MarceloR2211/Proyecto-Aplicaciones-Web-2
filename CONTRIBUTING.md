# Cómo trabajar en este repositorio

Guía del equipo para la gestión de configuración (sección 8.2 del informe).

## 1. Ramas
- `main`: versión estable. Está protegida: solo se cambia mediante *pull request* aprobado.
- Una rama por tarea o defecto, creada desde `main` actualizado:

| Prefijo | Uso | Ejemplo |
|---|---|---|
| `fix/` | Corrección de un defecto | `fix/D1-autenticacion-jwt` |
| `feat/` | Funcionalidad nueva | `feat/T10-requisitos` |
| `test/` | Pruebas automatizadas | `test/T14-pruebas-unitarias` |
| `docs/` | Documentación | `docs/T18-seccion-8` |
| `chore/` | Configuración y herramientas | `chore/T17-github-actions` |

## 2. Commits
Formato: `tipo(módulo): descripción en presente (ID)`

```
fix(auth): verifica el JWT y toma el rol del token (D1)
test(planes): agrega pruebas de validación de precio (T14)
```
Tipos: `fix`, `feat`, `test`, `docs`, `chore`, `refactor`. Un commit = un cambio lógico.

## 3. Pull requests
1. Abrir el PR hacia `main` y llenar la plantilla.
2. Asignar al revisor que corresponde: Integrante 1 → revisa al 3, Integrante 3 → al 2, Integrante 2 → al 1.
3. El revisor aplica el checklist del Anexo A y registra los defectos encontrados.
4. Se fusiona con *squash merge* cuando: hay 1 aprobación, GitHub Actions está en verde y no hay conversaciones abiertas.
5. Borrar la rama después de fusionar.

### Verificaciones automáticas (GitHub Actions, `.github/workflows/ci.yml`)
| Job | Qué revisa | ¿Bloquea el PR? |
|---|---|---|
| Backend (Node 22 y 24) | `npm run lint:ci`: 0 errores y como máximo 48 advertencias de ESLint | Sí |
| | `npm run test:coverage`: todas las pruebas pasan y la cobertura de líneas es ≥ 60 % | Sí |
| Frontend | `ng test --watch=false` y `ng build` | Sí |
| Dependencias | `npm audit --omit=dev --audit-level=high` en backend y frontend | Sí |

Antes de abrir el PR, ejecutar lo mismo en local: `npm run lint:ci` y `npm run test:coverage` en el backend, y `npx ng test --watch=false` en el frontend.
Si se corrigen advertencias de ESLint, bajar el número de `--max-warnings` en `package.json` para que no vuelvan a subir.

**Protección de `main`** (Settings → Branches → Add rule, patrón `main`): exigir pull request con 1 aprobación, exigir que pasen los checks *Backend (Node 22)*, *Backend (Node 24)*, *Frontend* y *Vulnerabilidades en dependencias*, y no permitir push directo.

## 4. Secretos
- Nunca subir `src/config/.env`. Copiar `src/config/.env.example` como `.env` y completar los valores localmente.
- El token de SonarQube y otras claves de CI van en *GitHub Secrets*, no en el código.

## 5. Versiones (etiquetas)
| Etiqueta | Contenido |
|---|---|
| `v1.0-linea-base` | Código original, antes de la evaluación |
| `v1.1-revision` | Fin de la revisión entre pares (hito H2) |
| `v2.0-mejorado` | Defectos críticos y altos corregidos, pruebas y CI (hito H3) |
