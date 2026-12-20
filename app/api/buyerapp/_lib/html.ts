// Small pages shown in the phone's browser
export function page(message: string, script = "", status = 200) {
  return new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="origin"><title>Payment</title>
<body style="font-family:sans-serif;text-align:center;padding:64px 24px"><h2>${message}</h2>${script}`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "origin", // HesabPay checks which website sent the customer
      },
    },
  );
}
