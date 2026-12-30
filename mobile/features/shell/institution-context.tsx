import { createContext, type PropsWithChildren, useContext } from "react";

const defaultInstitution = { code: "FUTA", name: "Federal University of Technology, Akure" } as const;

const InstitutionContext = createContext<typeof defaultInstitution | null>(null);

export function InstitutionProvider({ children }: PropsWithChildren) {
  return <InstitutionContext.Provider value={defaultInstitution}>{children}</InstitutionContext.Provider>;
}

export function useInstitution() {
  const institution = useContext(InstitutionContext);
  if (!institution) throw new Error("useInstitution must be used inside InstitutionProvider.");
  return institution;
}
