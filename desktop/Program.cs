using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

namespace EvgCrmDesktop
{
    static class Program
    {
        private const string AppUrl = "https://crm.evgconsultant.com/login";

        [STAThread]
        static void Main()
        {
            try
            {
                string browserPath = FindBrowser();
                if (!string.IsNullOrEmpty(browserPath))
                {
                    string profileDir = Path.Combine(
                        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                        "EVG-CRM-Desktop"
                    );
                    Directory.CreateDirectory(profileDir);

                    var startInfo = new ProcessStartInfo
                    {
                        FileName = browserPath,
                        Arguments = string.Format(
                            "--app=\"{0}\" --user-data-dir=\"{1}\" --new-window",
                            AppUrl,
                            profileDir
                        ),
                        UseShellExecute = false
                    };
                    Process.Start(startInfo);
                    return;
                }

                Process.Start(new ProcessStartInfo
                {
                    FileName = AppUrl,
                    UseShellExecute = true
                });
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Unable to launch EVG CRM:\n" + ex.Message,
                    "EVG CRM",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
            }
        }

        private static string FindBrowser()
        {
            string[] candidates = new[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Google\Chrome\Application\chrome.exe")
            };

            foreach (string path in candidates)
            {
                if (File.Exists(path))
                {
                    return path;
                }
            }
            return null;
        }
    }
}
