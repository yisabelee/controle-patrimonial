<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Rules
- Keep `.env` tracked (not in .gitignore): it holds only publishable backend keys and builds fail at runtime without the VITE_* values.
- Read Termos de Cessão through `public.listar_termos_cessao()` outside admin-only flows: the function withholds `processo_sei` from non-admins and PDF paths from unauthorized users at the data layer.
- Termos updates use the private `termos-cessao` broadcast topic as a data-free doorbell; do not subscribe the public page to row changes on the restricted base table.
