const GROUPS = [
  {
    title: 'Autenticacion',
    endpoints: [
      ['POST', '/api/v1/auth/register', 'Registro de arranque (primer administrador)'],
      ['POST', '/api/v1/auth/login', 'Inicio de sesion'],
      ['POST', '/api/v1/auth/refresh', 'Rotacion del refresh token'],
      ['POST', '/api/v1/auth/logout', 'Cierre de sesion'],
      ['GET', '/api/v1/auth/me', 'Usuario autenticado'],
    ],
  },
  {
    title: 'Usuarios',
    endpoints: [
      ['GET', '/api/v1/users', 'Listado paginado'],
      ['POST', '/api/v1/users', 'Alta de usuario'],
      ['PATCH', '/api/v1/users/{id}', 'Edicion'],
      ['DELETE', '/api/v1/users/{id}', 'Baja logica'],
    ],
  },
  {
    title: 'Campanas y contenido',
    endpoints: [
      ['POST', '/api/v1/media', 'Subida de imagen o video'],
      ['GET', '/api/v1/media/{id}/content', 'Descarga / streaming'],
      ['GET', '/api/v1/campaigns', 'Listado con filtros'],
      ['POST', '/api/v1/campaigns', 'Crear campana'],
      ['PATCH', '/api/v1/campaigns/{id}', 'Editar campana'],
      ['DELETE', '/api/v1/campaigns/{id}', 'Eliminar campana'],
      ['GET', '/api/v1/campaigns/available', 'Solo lo disponible ahora'],
    ],
  },
  {
    title: 'Reproductor (Electron)',
    endpoints: [
      ['GET', '/api/v1/player/playlist', 'Contenido vigente de la pantalla'],
      ['POST', '/api/v1/player/heartbeat', 'Señal de vida de la pantalla'],
    ],
  },
];

/** Indice legible de la API; el backend no expone interfaz de usuario. */
export default function Home() {
  return (
    <main style={{ maxWidth: 860, margin: '0 auto', padding: '3rem 1.5rem', lineHeight: 1.6 }}>
      <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>Advertising Backend</h1>
      <p style={{ opacity: 0.7, marginTop: 0 }}>
        API REST de campanas publicitarias para pantallas verticales. Documentacion completa en
        <code style={{ margin: '0 0.35rem' }}>docs/API.md</code>.
      </p>

      {GROUPS.map((group) => (
        <section key={group.title} style={{ marginTop: '2rem' }}>
          <h2 style={{ fontSize: '1.05rem', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.6 }}>
            {group.title}
          </h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {group.endpoints.map(([method, path, description]) => (
              <li
                key={`${method} ${path}`}
                style={{ display: 'flex', gap: '0.75rem', padding: '0.35rem 0', flexWrap: 'wrap' }}
              >
                <code style={{ minWidth: '4.5rem', fontWeight: 600 }}>{method}</code>
                <code style={{ minWidth: '18rem' }}>{path}</code>
                <span style={{ opacity: 0.7 }}>{description}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
