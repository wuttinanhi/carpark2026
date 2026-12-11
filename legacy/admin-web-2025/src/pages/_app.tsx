// import "bootstrap/dist/css/bootstrap.min.css";
// import { useEffect, useState } from "react";
// import { AdminAuthProvider } from "../../components/auth/auth.context";
// import { BaseService } from "../../libs/base.service";
// import "../styles/globals.css";

// export default function App({ Component, pageProps }) {
//   const [apiUrl, setApiUrl] = useState("");

//   useEffect(() => {
//     fetch("/api/url")
//       .then((res) => res.json())
//       .then((data) => {
//         BaseService.setApiUrl(data.apiUrl);
//         setApiUrl(data.apiUrl);
//       });
//   }, []);

//   if (!apiUrl) return null;

//   return (
//     <>
//       <AdminAuthProvider>
//         <title>Car Parking Reservation System</title>
//         <Component {...pageProps} />
//       </AdminAuthProvider>
//     </>
//   );
// }
