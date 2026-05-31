 using Microsoft.AspNetCore.Mvc;

namespace erpcollage.Controllers
{
    public class DashboardController : Base
    {
        public IActionResult dashboard()
        {
            return View();
        }
    }
}
