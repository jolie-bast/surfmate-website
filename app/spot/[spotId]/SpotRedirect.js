"use client";

import { useEffect } from "react";

export default function SpotRedirect({ target }) {
  useEffect(() => {
    window.location.replace(target);
  }, [target]);
  return (
    <main className="sm-container" style={{ padding: "80px 24px" }}>
      <p>Opening the spot… <a href={target}>Continue</a></p>
    </main>
  );
}
