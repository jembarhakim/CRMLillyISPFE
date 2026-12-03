export type CreateAreaRequest = {
    name_city: string,
    name_subdistrict: string,
    name_village: string,
    code_name: string,
  }

export type ResolveAreaRequest = Pick<CreateAreaRequest, "name_city" | "name_subdistrict" | "name_village">