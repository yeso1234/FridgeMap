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

- Food data lives in a single FoodsProvider context (src/hooks/use-foods.tsx) persisted via src/lib/fridge.ts storage helpers — swap those helpers to move to a server DB.
- Storage locations live in a single persisted collection in FoodsProvider, migrated from legacy built-in zones and drawers; all views and selectors use it so deleted shelves stay deleted and existing food IDs remain valid.
- Compartment removal updates zones and food placement together through removeStorageZone; occupied compartments require a valid destination to prevent orphaned or lost foods.
