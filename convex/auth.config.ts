const issuerDomain =
  process.env.CLERK_JWT_ISSUER_DOMAIN ??
  "https://fit-earwig-37.clerk.accounts.dev";

const config = {
  providers: [
    {
      domain: issuerDomain,
      applicationID: "convex",
    },
  ],
};

export default config;
