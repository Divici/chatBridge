import { z } from "zod";

/**
 * Plugin manifest — describes a plugin's capabilities and metadata.
 */
export const PluginManifestSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  version: z.string(),
  url: z.string().url(),
  icon: z.string().optional(),
  tools: z.array(
    z.object({
      name: z.string(),
      description: z.string(),
      parameters: z.record(z.unknown()),
    })
  ),
  permissions: z
    .array(z.enum(["camera", "microphone", "geolocation", "clipboard"]))
    .default([]),
  sandbox: z
    .object({
      allowScripts: z.boolean().default(true),
      allowSameOrigin: z.boolean().default(false),
      allowPopups: z.boolean().default(false),
    })
    .default({}),
});

export type PluginManifest = z.infer<typeof PluginManifestSchema>;
