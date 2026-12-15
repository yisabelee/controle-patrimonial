# Roadmap

## Concluído
- [x] Diagnosticar estrutura da tabela `termos_cessao` no banco (colunas, tipos, `localizacao_atual`, migrações aplicadas) — sem alterar nada.

## Em aberto
- [ ] Corrigir a consulta pública de Termos de Cessão, ocultando o processo SEI e os PDFs de visitantes sem perfil autorizado.
- [ ] Configurar a atualização em tempo real da listagem pública de termos e vínculos.
- [ ] Registrar as migrações do módulo Termos de Cessão no histórico de migrações do projeto (hoje o schema existe no banco, mas não está no diário de migrações).
- [ ] Validar em navegador o fluxo completo de Termos de Cessão: consulta pública, cadastrar termo, anexar PDF, abrir pelo link assinado, editar e excluir.
- [ ] Validar em navegador os fluxos de login, conferência física e exportação de PDF/Excel.
