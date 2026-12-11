-- O gestor (11/12/2026): tudo o que o dono da loja faz, menos as configurações da Loja.
ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'gestor';
