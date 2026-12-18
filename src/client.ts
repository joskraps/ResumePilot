const printButton = document.querySelector<HTMLButtonElement>("[data-print]")
if (printButton) {
  printButton.hidden = false
  printButton.addEventListener("click", () => window.print())
}

const layoutControl = document.querySelector<HTMLElement>("[data-layout-control]")
const resume = document.querySelector<HTMLElement>("#resume-document")
if (layoutControl && resume) {
  const layoutButtons = layoutControl.querySelectorAll<HTMLButtonElement>("[data-layout]")
  for (const button of layoutButtons) {
    button.addEventListener("click", () => {
      resume.classList.toggle("ats-view", button.dataset.layout === "ats")
      for (const option of layoutButtons) {
        option.setAttribute("aria-pressed", String(option === button))
      }
    })
  }
  layoutControl.hidden = false
}
