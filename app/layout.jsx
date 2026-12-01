import { Geist, Geist_Mono, Open_Sans, Playfair_Display } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import Navbar from "@/components/Navbar";
import "./splash.css"
import { Montserrat } from "next/font/google";
import SplashScreen from "@/components/SplashScreen";
import ChatAI from "@/components/ChatAI";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const montserrat  = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
})

const openSans = Open_Sans({
  subsets: ["latin"],
})

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
})


export const metadata = {
  title: "Ranusaji",
  description: "Kuliner Indonesia",
};



export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${montserrat.variable} ${openSans.variable} ${playfairDisplay.variable} h-full antialiased`}
    >
      <head>
        <noscript>
          <style>{`#splash{display:none!important}`}</style>     
        </noscript>
      </head>
      <body className="min-h-full flex flex-col overflow-x-hidden">
        <Script src="/splash-init.js" strategy="beforeInteractive" />
        <SplashScreen/>
        <Navbar/>
        {children}
        <ChatAI/>
      </body>
    </html>
  );
}
