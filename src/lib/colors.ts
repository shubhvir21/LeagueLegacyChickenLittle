// Team colors for Chicken Little. One fixed color per manager, distinct from the other league site.

export const TEAM_COLORS: Record<string, string> = {
  '{6D61B27F-40A6-458D-9E78-05FB3B3B1459}': '#F4A261', // Shubh Vir
  '{2B5F850A-1FAB-4AFE-9F85-0A1FABAAFE2E}': '#2A9D8F', // Bobby Roach
  '{FF9BFB07-B951-4927-9F25-62ED04E23743}': '#E76F51', // Evan McDonald
  '{2121DF7E-4C43-4A8E-9397-7C5006247833}': '#E9C46A', // Jack White
  '{CC427B15-EB88-4DFC-93B5-DD03031C5A4D}': '#8AB17D', // Connor Fitzsimmons
  '{3954FC12-8B75-4E03-835C-002A8DF75CC7}': '#F28482', // Michael Bednar
  '{DF3BF866-00B0-4208-9C5A-61E8858C931D}': '#84A59D', // Andre Vlahakis
  '{557A85A4-CB31-445C-BA85-A4CB31645C13}': '#F6BD60', // Peter Ells
  '{CA3893D7-3186-4EC5-B893-D73186DEC5FD}': '#90BE6D', // Gage Duchon
  '{C51C902A-1C87-4F83-9D39-DFE8D296D465}': '#F94144', // Ben Bates
  '{F479DEFE-F171-4912-89EF-2DA202BE8D91}': '#577590', // Marc Carola
  '{CC508AEE-E6C6-411B-871C-631F28049E25}': '#F8961E', // AJ Febles
  '{FF95C8EC-8E6D-4CFE-A9F7-6738E87B8CF6}': '#B08968', // Lane White
  '{A24F19C0-4670-4DB4-8F19-C04670CDB478}': '#6D6875', // Andrew Donohue
  '{02FE95D4-8B9B-4CF7-B770-177FE716F3D4}': '#43AA8B', // Finnegan Driscoll
  '{4AFA2183-E330-4081-80B4-D0C9CF1EB882}': '#BC6C25', // Shaan Jasti
}

const FALLBACK = ['#CDB4DB', '#A2D2FF', '#BDE0FE', '#FFC8DD']

export function teamColor(id: string): string {
  if (TEAM_COLORS[id]) return TEAM_COLORS[id]
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return FALLBACK[h % FALLBACK.length]
}

export function archivedColor(name: string): string {
  return teamColor(name)
}
