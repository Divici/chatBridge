import { getAllPlugins } from "@/lib/plugins/registry";
import { createServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const plugins = getAllPlugins().map(
    ({ sideEffectTools: _sideEffectTools, ...plugin }) => plugin
  );
  return Response.json(plugins);
}
