using erpcollage.Models;
using Microsoft.AspNetCore.Mvc;

namespace erpcollage.Controllers
{
    
    public class ManageMasterController : Controller
    {
        [Route("~/master/year-master")]
        public IActionResult YearMaster()
        {
            if (HttpRequestExtensions.IsAjaxRequest(Request))
            {
                return PartialView("_YearMaster");
            }

            return View();
        }


        [Route("~/master/session-master")]
        public IActionResult SessionMaster()
        {
            if (HttpRequestExtensions.IsAjaxRequest(Request))
            {
                return PartialView("_SessionMaster");
            }

            return View();
        }

        [Route("~/master/course-master")]
        public IActionResult CousreMaster()
        {
            if (HttpRequestExtensions.IsAjaxRequest(Request))
            {
                return PartialView("_CourseMaster");
            }

            return View();
        }
    }
}
