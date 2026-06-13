-- ==========================================
-- SCRIPT DE CORREÇÃO DE POLÍTICAS RLS E LOOPS
-- ==========================================

-- 1. FUNÇÕES DE SEGURANÇA COM SECURITY DEFINER E SET search_path
-- Define 'SECURITY DEFINER' e 'SET search_path = public' para que as funções rodem com
-- os privilégios do superusuário 'postgres' e acessem a tabela administrators ignorando as políticas RLS.
-- Isso previne o erro 42P17 (infinite recursion).

CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.administrators
    WHERE id = auth.uid() AND status = 'active'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.administrators
    WHERE id = auth.uid() AND role = 'SUPER_ADMIN'::public.admin_role AND status = 'active'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 2. TRIGGER DE VALIDAÇÃO DE ATUALIZAÇÃO (UPDATE) EM ADMINISTRATORS
-- Em vez de usar políticas RLS recursivas complexas ou consultar user_metadata do auth.jwt(),
-- usamos um trigger de banco de dados 'BEFORE UPDATE' que valida de forma segura a integridade.
CREATE OR REPLACE FUNCTION public.check_admin_update()
RETURNS TRIGGER AS $$
BEGIN
  -- Se o operador logado for um SUPER_ADMIN ativo, permite qualquer alteração
  IF EXISTS (
    SELECT 1 FROM public.administrators
    WHERE id = auth.uid() AND role = 'SUPER_ADMIN'::public.admin_role AND status = 'active'
  ) THEN
    RETURN NEW;
  END IF;

  -- Se não for super admin, o usuário só pode atualizar o próprio perfil
  IF auth.uid() <> NEW.id THEN
    RAISE EXCEPTION 'Acesso negado. Apenas super administradores podem gerenciar outros perfis.';
  END IF;

  -- Um administrador comum não pode mudar o seu próprio papel (role) ou status (active/inactive)
  IF NEW.role <> OLD.role OR NEW.status <> OLD.status THEN
    RAISE EXCEPTION 'Acesso negado. Você não pode alterar seu próprio papel (role) ou status.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Associa o trigger à tabela administrators
DROP TRIGGER IF EXISTS before_admin_update ON public.administrators;
CREATE TRIGGER before_admin_update
  BEFORE UPDATE ON public.administrators
  FOR EACH ROW EXECUTE FUNCTION public.check_admin_update();

-- 3. LIMPEZA DINÂMICA DAS POLÍTICAS EXISTENTES
-- Remove todas as políticas RLS configuradas na tabela 'administrators' para evitar conflitos residuais.
DO $$ 
DECLARE 
    pol record;
BEGIN
    FOR pol IN 
        SELECT policyname 
        FROM pg_policies 
        WHERE schemaname = 'public' AND tablename = 'administrators'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.administrators', pol.policyname);
    END LOOP;
END $$;

-- 4. POLÍTICAS RLS SEGURAS E LIVRES DE LOOP PARA PUBLIC.ADMINISTRATORS
ALTER TABLE public.administrators ENABLE ROW LEVEL SECURITY;

-- Qualquer administrador autenticado pode ler a si mesmo, e administradores ativos podem ler outros perfis
CREATE POLICY "Permitir leitura de si mesmo ou por admins ativos" ON public.administrators
    FOR SELECT TO authenticated 
    USING (auth.uid() = id OR public.is_active_admin());

-- Qualquer administrador autenticado pode atualizar sua própria linha (ex: last_access), e super admins atualizam tudo
CREATE POLICY "Permitir update para si mesmo ou super admins" ON public.administrators
    FOR UPDATE TO authenticated 
    USING (auth.uid() = id OR public.is_super_admin());

-- Apenas super administradores ativos podem deletar perfis da tabela administrators
CREATE POLICY "Permitir delete apenas para super admins" ON public.administrators
    FOR DELETE TO authenticated 
    USING (public.is_super_admin());

-- 5. CONFIGURAÇÃO DE POLÍTICAS DE OUTRAS TABELAS OPERACIONAIS
-- Garante que todas as outras tabelas continuem usando a função is_active_admin() atualizada de forma segura
DROP POLICY IF EXISTS "Administradores ativos operam lock_users" ON public.lock_users;
CREATE POLICY "Administradores ativos operam lock_users" ON public.lock_users
    FOR ALL TO authenticated USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Administradores ativos operam rfid_credentials" ON public.rfid_credentials;
CREATE POLICY "Administradores ativos operam rfid_credentials" ON public.rfid_credentials
    FOR ALL TO authenticated USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Administradores ativos operam fingerprint_credentials" ON public.fingerprint_credentials;
CREATE POLICY "Administradores ativos operam fingerprint_credentials" ON public.fingerprint_credentials
    FOR ALL TO authenticated USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Administradores ativos operam pending_commands" ON public.pending_commands;
CREATE POLICY "Administradores ativos operam pending_commands" ON public.pending_commands
    FOR ALL TO authenticated USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Administradores ativos operam access_logs" ON public.access_logs;
CREATE POLICY "Administradores ativos operam access_logs" ON public.access_logs
    FOR ALL TO authenticated USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Administradores ativos operam technical_logs" ON public.technical_logs;
CREATE POLICY "Administradores ativos operam technical_logs" ON public.technical_logs
    FOR ALL TO authenticated USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

-- 6. RECRIAÇÃO DO TRIGGER DE CRIAÇÃO AUTOMÁTICA DE ADMINS
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.administrators (id, name, login, email, role, status)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'name', 'Novo Administrador'),
    COALESCE(new.raw_user_meta_data->>'login', split_part(new.email, '@', 1)),
    new.email,
    COALESCE((new.raw_user_meta_data->>'role')::admin_role, 'ADMIN'::admin_role),
    'active'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
