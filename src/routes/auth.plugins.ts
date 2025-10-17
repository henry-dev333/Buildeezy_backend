import fastifyCors from "@fastify/cors";
import fastifyHelmet from "@fastify/helmet";
import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { CSRF_PROTECTION_HEADER } from "../utility/csrfProtectionHeader";

export { registerGlobalAuthPlugins, registerAuthPlugins };

declare module "fastify" {
  interface FastifyRequest {
    isBrowserLikeRequest: () => boolean;
  }
}

async function registerGlobalAuthPlugins(
  app: FastifyInstance,
  { corsAllowedHeaders }: { corsAllowedHeaders: string[] }
) {
  await app.register(fastifyCors, {
    origin: (origin, cb) => {
      if (!origin) {
        cb(null, true);
        return;
      }

      const allowedIpAddresses = [
        "3.64.89.224", // Pawapay Sandbox IP
        "18.192.208.15", // Pawapay Production IP 1
        "18.195.113.136", // Pawapay Production IP 2
        "3.72.212.107", // Pawapay Production IP 3
        "54.73.125.42", // Pawapay Production IP 4
        "54.155.38.214", // Pawapay Production IP 5
        "54.73.130.113", // Pawapay Production IP 6
        // "192.168.29.130"
      ];

      const hostname = new URL(origin).hostname;

      // Allow specific hostnames
      const allowedHostnames = [
        "app.buildeezy.com",
        "development.buildeezy.com",
        "staging.buildeezy.com",
        "localhost",
        // "192.168.29.130",
      ];

      // Check if the request's origin is allowed
      if (allowedHostnames.includes(hostname)) {
        cb(null, true);
        return;
      }

      // Check if the request's IP is in the list of allowed IPs
      const ip = origin.split(":")[0];
      if (allowedIpAddresses.includes(ip)) {
        cb(null, true);
        return;
      }

      // Reject requests from disallowed origins or IPs
      cb(new Error("Not allowed"), false);
    },
    credentials: true,
    allowedHeaders: [...corsAllowedHeaders, CSRF_PROTECTION_HEADER],
    exposedHeaders: "Set-Cookie",
  });

  await app.register(fastifyHelmet, {
    referrerPolicy: { policy: "origin" },
    enableCSPNonces: true,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "validator.swagger.io"],
        scriptSrc: [
          "'self'",
          ...["'nonce-swaggerRefreshTokenHack'", ...app.swaggerCSP.script],
        ],
        styleSrc: ["'self'", "https:", ...app.swaggerCSP.script],
      },
    },
  });
}

function registerAuthPlugins(app: FastifyInstance) {
  app.decorateRequest("isBrowserLikeRequest", function (this: FastifyRequest) {
    return false;
  });
  app.addHook("onRequest", csrfProtectionHook);
}

async function csrfProtectionHook(req: FastifyRequest, reply: FastifyReply) {
  if (req.isBrowserLikeRequest() && !(CSRF_PROTECTION_HEADER in req.headers)) {
    req.log.warn("Expected CSRF protection header missing");
    return reply.status(401).send({
      errors: [
        {
          title: "Missing CSRF header",
          detail: `"${CSRF_PROTECTION_HEADER}" not found in request`,
        },
      ],
    });
  }
}
