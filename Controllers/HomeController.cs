 using erpcollage.Models;
using Microsoft.AspNetCore.Mvc;
using System.Diagnostics;

namespace erpcollage.Controllers
{
    public class HomeController : Base
    {
        public IActionResult Index()
        {
            return View();
        }

        public IActionResult Privacy()
        {
            return View();
        }

        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public IActionResult Error()
        {
            return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
        }



        public IActionResult login()
        {
            //return View();
            return RedirectToAction("dashboard", "Dashboard");
        }
    }
}
