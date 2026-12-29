'use client';
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/authStore";
import Link from "next/link";


function Navbar(){
    const { user, clearUser } = useAuthStore();

    return (
    <nav className="p-4 md:p-6 shadow-md bg-gray-900 text-white">
      <div className="container mx-auto flex flex-col md:flex-row justify-between items-center">
        <a href="#" className="text-xl font-bold mb-4 md:mb-0">
          SnapShop
        </a>
       {user ? (
  <>
    <span className="mr-4">
      Welcome
    </span>
    <Button
      onClick={() => clearUser()}
      className="w-full md:w-auto bg-slate-100 text-black hover:text-white hover:bg-gray-600"
    >
      Logout
    </Button>
  </>
) : (
  <Link href="/sign-in">
    <Button className="w-full md:w-auto bg-slate-100 text-black hover:text-white hover:bg-gray-600">
      Login
    </Button>
  </Link>
)}

      </div>
    </nav>
  )
}

export default Navbar;