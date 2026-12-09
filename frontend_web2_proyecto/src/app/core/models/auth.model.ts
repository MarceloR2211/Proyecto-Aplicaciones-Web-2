// ===== LOGIN =====
export interface LoginRequest {
  username: string;
  password: string;
}

export interface Usuario {
  id: number;
  username: string;
  nombre_completo: string;
  rol: 'admin' | 'usuario';
  mustChangePassword: boolean;
}

export interface LoginResponse {
  error: boolean;
  message: string;
  token: string; // JWT firmado por el backend (Authorization: Bearer <token>)
  user: Usuario;
}

// Lo que persistimos en localStorage tras un login exitoso
export interface SesionActiva {
  token: string;
}

// ===== CAMBIO DE CONTRASEÑA =====
export interface ChangePasswordRequest {
  currentPassword: string; // el backend identifica al usuario por el token (D3)
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordResponse {
  error: boolean;
  message: string;
  redirectTo: string;
}

// ===== LOGOUT =====
export interface LogoutResponse {
  error: boolean;
  message: string;
  clearToken: boolean;
  redirectTo: string;
}

// ===== REGISTRO DE USUARIOS =====
export interface RegistroUsuarioRequest {
  username: string;
  password: string;
  nombre_completo: string;
  email: string;
  dni?: string;
  telefono?: string;
  fecha_nacimiento?: string;
  ubigeo?: string;
  zona?: string;
  // El rol no se envía: el backend registra siempre como 'usuario' (D2)
}

export interface RegistroUsuarioResponse {
  error: boolean;
  message: string;
  usuario: {
    id: number;
    username: string;
    dni: string;
    nombre_completo: string;
    email: string;
    rol: string;
  };
}