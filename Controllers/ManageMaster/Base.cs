using Microsoft.AspNetCore.Mvc;

namespace erpcollage.Controllers
{
    public class Base : Controller
    {
        public IActionResult Index()
        {
            return View();
        }
    }
}
