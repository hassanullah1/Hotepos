// Where HesabPay sends the customer back. It never marks anything as paid.
import { page } from "../../../_lib/html";

export async function GET(req: Request) {
  const ok = new URL(req.url).searchParams.get("back") === "success";
  return page(
    ok
      ? "Thank you. Return to the app to see your payment."
      : "Payment was not completed. Return to the app to try again.",
  );
}
