import type { LoaderFunctionArgs } from "react-router";
import { redirect } from "react-router";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  
  // Always redirect to /app for embedded apps
  // This ensures the app uses the proper authentication flow
  throw redirect(`/app?${url.searchParams.toString()}`);
};

export default function Index() {
  return null; // This will never render due to redirect
}
