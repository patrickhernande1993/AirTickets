-- Tabela de inventário de equipamentos de TI
CREATE TABLE IF NOT EXISTS equipamentos (
  id              uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  nome            text NOT NULL,
  categoria       text NOT NULL CHECK (categoria IN ('CELULAR', 'NOTEBOOK', 'OUTRO')) DEFAULT 'NOTEBOOK',
  marca           text,
  modelo          text,
  numero_serie    text,
  patrimonio      text,
  status          text NOT NULL CHECK (status IN ('ATIVO', 'INATIVO', 'MANUTENCAO', 'DESCARTADO')) DEFAULT 'ATIVO',
  responsavel_nome text,
  setor           text,
  data_aquisicao  date,
  observacao      text,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

-- Atualiza updated_at automaticamente
CREATE OR REPLACE FUNCTION update_equipamentos_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_equipamentos_updated_at
  BEFORE UPDATE ON equipamentos
  FOR EACH ROW EXECUTE PROCEDURE update_equipamentos_updated_at();

-- RLS: apenas admins podem gerenciar; todos autenticados podem visualizar
ALTER TABLE equipamentos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view equipamentos"
  ON equipamentos FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert equipamentos"
  ON equipamentos FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
  );

CREATE POLICY "Admins can update equipamentos"
  ON equipamentos FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
  );

CREATE POLICY "Admins can delete equipamentos"
  ON equipamentos FOR DELETE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN')
  );
