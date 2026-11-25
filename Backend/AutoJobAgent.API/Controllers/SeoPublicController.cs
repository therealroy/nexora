using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AutoJobAgent.API.Controllers;

[AllowAnonymous]
[ApiController]
public class SeoPublicController : ControllerBase
{
    private readonly ISeoService _seoService;

    public SeoPublicController(ISeoService seoService)
    {
        _seoService = seoService;
    }

    [HttpGet("sitemap.xml")]
    [Produces("application/xml")]
    public async Task<IActionResult> GetSitemapXml()
    {
        var xml = await _seoService.GenerateXmlSitemapAsync();
        return Content(xml, "application/xml", System.Text.Encoding.UTF8);
    }

    [HttpGet("robots.txt")]
    [Produces("text/plain")]
    public async Task<IActionResult> GetRobotsTxt()
    {
        var txt = await _seoService.GetRobotsTxtAsync();
        return Content(txt, "text/plain", System.Text.Encoding.UTF8);
    }
}

