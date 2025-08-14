class ChestForgeApp {
  constructor() {
    this.currentView = "today"
    this.currentWeek = 1
    this.userId = "local"
    this.logs = []
    this.currentExercise = null
    this.timer = {
      minutes: 1,
      seconds: 30,
      isRunning: false,
      intervalId: null,
    }

    this.init()
  }

  init() {
    this.loadData()
    this.bindEvents()
    this.updateView()
    this.loadTodayWorkout()
  }

  // Data Management
  loadData() {
    const savedData = localStorage.getItem("chestforge-data")
    if (savedData) {
      const data = JSON.parse(savedData)
      this.currentWeek = data.currentWeek || 1
      this.userId = data.userId || "local"
      this.logs = data.logs || []
    }
  }

  saveData() {
    const data = {
      currentWeek: this.currentWeek,
      userId: this.userId,
      logs: this.logs,
    }
    localStorage.setItem("chestforge-data", JSON.stringify(data))
  }

  // Event Binding
  bindEvents() {
    // Navigation
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        this.switchView(e.target.dataset.view)
      })
    })

    // Week controls
    document.getElementById("prev-week")?.addEventListener("click", () => {
      if (this.currentWeek > 1) {
        this.currentWeek--
        this.updateWeeklyView()
      }
    })

    document.getElementById("next-week")?.addEventListener("click", () => {
      if (this.currentWeek < 8) {
        this.currentWeek++
        this.updateWeeklyView()
      }
    })

    // Settings
    document.getElementById("current-week-setting")?.addEventListener("change", (e) => {
      this.currentWeek = Number.parseInt(e.target.value)
      this.saveData()
      this.updateView()
    })

    document.getElementById("user-id")?.addEventListener("change", (e) => {
      this.userId = e.target.value
      this.saveData()
    })

    // Data management
    document.getElementById("export-data")?.addEventListener("click", () => {
      this.exportData()
    })

    document.getElementById("import-data")?.addEventListener("click", () => {
      document.getElementById("import-file").click()
    })

    document.getElementById("import-file")?.addEventListener("change", (e) => {
      this.importData(e.target.files[0])
    })

    document.getElementById("clear-data")?.addEventListener("click", () => {
      if (confirm("Are you sure you want to clear all data? This cannot be undone.")) {
        this.clearData()
      }
    })

    // Modal
    document.getElementById("close-modal")?.addEventListener("click", () => {
      this.closeModal()
    })

    document.getElementById("exercise-modal")?.addEventListener("click", (e) => {
      if (e.target.id === "exercise-modal") {
        this.closeModal()
      }
    })

    document.getElementById("show-video")?.addEventListener("click", () => {
      this.showVideoPlayer()
    })

    document.getElementById("close-video")?.addEventListener("click", () => {
      this.hideVideoPlayer()
    })

    // Timer
    document.getElementById("start-timer")?.addEventListener("click", () => {
      this.startTimer()
    })

    document.getElementById("pause-timer")?.addEventListener("click", () => {
      this.pauseTimer()
    })

    document.getElementById("reset-timer")?.addEventListener("click", () => {
      this.resetTimer()
    })

    // Set logging
    document.getElementById("add-set")?.addEventListener("click", () => {
      this.addSet()
    })
  }

  // View Management
  switchView(viewName) {
    this.currentView = viewName

    // Update navigation
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.remove("active")
    })
    document.querySelector(`[data-view="${viewName}"]`).classList.add("active")

    // Update views
    document.querySelectorAll(".view").forEach((view) => {
      view.classList.remove("active")
    })
    document.getElementById(`${viewName}-view`).classList.add("active")

    // Load view-specific data
    switch (viewName) {
      case "today":
        this.loadTodayWorkout()
        break
      case "weekly":
        this.updateWeeklyView()
        break
      case "progress":
        this.updateProgressView()
        break
      case "settings":
        this.updateSettingsView()
        break
    }
  }

  updateView() {
    this.switchView(this.currentView)
  }

  // Today's Workout
  loadTodayWorkout() {
    const today = new Date().toISOString().slice(0, 10)
    const todayPlan = window.workoutGenerator.getTodayPlan({
      dateISO: today,
      week: this.currentWeek,
      userId: this.userId,
      recentLogs: this.logs,
    })

    this.renderTodayWorkout(todayPlan)
  }

  renderTodayWorkout(plan) {
    // Update header info
    document.getElementById("current-phase").textContent = plan.phase
    document.getElementById("current-phase").className = `phase-badge ${plan.phase}`
    document.getElementById("current-week").textContent = this.currentWeek

    const date = new Date(plan.date)
    document.getElementById("workout-date").textContent = date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })

    // Render stimulus tags
    const stimulusContainer = document.getElementById("stimulus-tags")
    stimulusContainer.innerHTML = ""
    plan.targetStimulus.forEach((stimulus) => {
      const tag = document.createElement("span")
      tag.className = "stimulus-tag"
      tag.textContent = stimulus
      stimulusContainer.appendChild(tag)
    })

    // Render warmup
    this.renderExerciseList("warmup-list", plan.warmup, "warmup")

    // Render main exercises
    this.renderExerciseList("main-exercises", plan.exercises, "exercise")

    // Render accessories
    this.renderExerciseList("accessories", plan.accessories, "exercise")

    // Render cooldown
    this.renderExerciseList("cooldown-list", plan.cooldown, "cooldown")

    // Render notes
    document.getElementById("workout-notes-text").textContent = plan.notes
  }

  renderExerciseList(containerId, exercises, type) {
    const container = document.getElementById(containerId)
    container.innerHTML = ""

    exercises.forEach((exercise) => {
      const item = document.createElement("div")

      if (type === "warmup") {
        item.className = "warmup-item"
        item.innerHTML = `
                    <span>${exercise.name}</span>
                    <span>${exercise.timeSec ? `${exercise.timeSec}s` : `${exercise.reps} reps`}</span>
                `
      } else if (type === "cooldown") {
        item.className = "cooldown-item"
        item.innerHTML = `
                    <span>${exercise.name}</span>
                    <span>${exercise.timeSec}s</span>
                `
      } else {
        item.className = "exercise-item"
        item.addEventListener("click", () => this.openExerciseModal(exercise))

        item.innerHTML = `
                    <div class="exercise-header">
                        <span class="exercise-name">${exercise.name}</span>
                        <div class="exercise-actions">
                            <span class="exercise-variation">${exercise.variation}</span>
                            ${exercise.videoUrl ? '<button class="video-btn">▶️ Video</button>' : ""}
                        </div>
                    </div>
                    <div class="exercise-details">
                        <div class="exercise-detail">
                            <strong>${exercise.sets}</strong> sets
                        </div>
                        <div class="exercise-detail">
                            <strong>${exercise.targetReps}</strong> reps
                        </div>
                        <div class="exercise-detail">
                            RIR <strong>${exercise.rir}</strong>
                        </div>
                        <div class="exercise-detail">
                            <strong>${exercise.restSec}s</strong> rest
                        </div>
                        ${exercise.tempo ? `<div class="exercise-detail">Tempo <strong>${exercise.tempo}</strong></div>` : ""}
                    </div>
                `

        if (exercise.videoUrl) {
          const videoBtn = item.querySelector(".video-btn")
          if (videoBtn) {
            videoBtn.addEventListener("click", (e) => {
              e.stopPropagation()
              this.openExerciseModal(exercise)
              // Auto-show video when clicking video button
              setTimeout(() => {
                this.showVideoPlayer()
              }, 100)
            })
          }
        }
      }

      container.appendChild(item)
    })
  }

  // Weekly Plan
  updateWeeklyView() {
    document.getElementById("display-week").textContent = this.currentWeek

    // Update button states
    document.getElementById("prev-week").disabled = this.currentWeek <= 1
    document.getElementById("next-week").disabled = this.currentWeek >= 8

    const weeklyPlan = window.workoutGenerator.getWeeklyPlan({
      week: this.currentWeek,
      userId: this.userId,
      recentLogs: this.logs,
    })

    this.renderWeeklyPlan(weeklyPlan)
  }

  renderWeeklyPlan(plan) {
    const container = document.getElementById("weekly-plan")
    container.innerHTML = ""

    plan.days.forEach((day) => {
      const dayCard = document.createElement("div")
      dayCard.className = "day-card fade-in"

      const date = new Date(day.date)
      const dayName = date.toLocaleDateString("en-US", { weekday: "long" })
      const dateStr = date.toLocaleDateString("en-US", { month: "short", day: "numeric" })

      dayCard.innerHTML = `
                <div class="day-header">
                    <div class="day-date">${dayName}, ${dateStr}</div>
                    <div class="day-phase">${day.phase} phase</div>
                </div>
                <div class="day-exercises">
                    ${day.exercises
                      .map(
                        (ex) => `
                        <div class="exercise-summary">
                            <span class="exercise-name">${ex.name}</span>
                            <span class="exercise-volume">${ex.sets} × ${ex.targetReps}</span>
                        </div>
                    `,
                      )
                      .join("")}
                    ${day.accessories
                      .map(
                        (ex) => `
                        <div class="exercise-summary accessory">
                            <span class="exercise-name">${ex.name}</span>
                            <span class="exercise-volume">${ex.sets} × ${ex.targetReps}</span>
                        </div>
                    `,
                      )
                      .join("")}
                </div>
            `

      container.appendChild(dayCard)
    })
  }

  // Progress View
  updateProgressView() {
    const perf = window.workoutGenerator.summarizeRecentChest(this.logs)
    const prs = window.workoutGenerator.derivePRs(this.logs)

    // Update stats
    document.getElementById("avg-rir").textContent = perf.avgRIR ? perf.avgRIR.toFixed(1) : "N/A"
    document.getElementById("hit-rate").textContent = perf.hitRate ? `${Math.round(perf.hitRate * 100)}%` : "N/A"
    document.getElementById("total-sessions").textContent = this.getSessionCount()

    // Update PRs
    document.getElementById("best-single").textContent = prs.bestSingleSet ? `${prs.bestSingleSet} reps` : "N/A"
    document.getElementById("best-two-min").textContent = prs.bestTwoMin ? `${prs.bestTwoMin} reps` : "N/A"

    // Update recent sessions
    this.renderRecentSessions()
  }

  getSessionCount() {
    const sessions = new Set()
    this.logs.forEach((log) => sessions.add(log.date))
    return sessions.size
  }

  renderRecentSessions() {
    const container = document.getElementById("recent-sessions-list")
    container.innerHTML = ""

    const sessionMap = new Map()
    this.logs.forEach((log) => {
      if (!sessionMap.has(log.date)) {
        sessionMap.set(log.date, [])
      }
      sessionMap.get(log.date).push(log)
    })

    const recentSessions = Array.from(sessionMap.entries())
      .sort(([a], [b]) => new Date(b) - new Date(a))
      .slice(0, 5)

    recentSessions.forEach(([date, logs]) => {
      const sessionItem = document.createElement("div")
      sessionItem.className = "session-item"

      const avgRIR = logs.reduce((sum, log) => sum + (log.rir || 0), 0) / logs.length
      const totalSets = logs.length

      sessionItem.innerHTML = `
                <div class="session-date">${new Date(date).toLocaleDateString()}</div>
                <div class="session-stats">
                    <span>${totalSets} sets</span>
                    <span>RIR ${avgRIR.toFixed(1)}</span>
                </div>
            `

      container.appendChild(sessionItem)
    })
  }

  // Settings View
  updateSettingsView() {
    document.getElementById("current-week-setting").value = this.currentWeek
    document.getElementById("user-id").value = this.userId
  }

  // Exercise Modal
  openExerciseModal(exercise) {
    this.currentExercise = exercise

    // Populate modal
    document.getElementById("modal-exercise-name").textContent = exercise.name
    document.getElementById("modal-sets").textContent = exercise.sets
    document.getElementById("modal-reps").textContent = exercise.targetReps
    document.getElementById("modal-rir").textContent = exercise.rir
    document.getElementById("modal-rest").textContent = `${exercise.restSec}s`

    const tempoRow = document.getElementById("modal-tempo-row")
    if (exercise.tempo) {
      tempoRow.style.display = "flex"
      document.getElementById("modal-tempo").textContent = exercise.tempo
    } else {
      tempoRow.style.display = "none"
    }

    const videoContainer = document.getElementById("video-container")
    const showVideoBtn = document.getElementById("show-video")

    if (exercise.videoUrl) {
      showVideoBtn.style.display = "block"
      const videoFrame = document.getElementById("exercise-video")
      videoFrame.src = exercise.videoUrl
    } else {
      showVideoBtn.style.display = "none"
      videoContainer.style.display = "none"
    }

    // Setup timer
    this.timer.minutes = Math.floor(exercise.restSec / 60)
    this.timer.seconds = exercise.restSec % 60
    this.updateTimerDisplay()

    // Load existing sets
    this.loadExistingSets()

    // Show modal
    document.getElementById("exercise-modal").classList.add("active")
  }

  closeModal() {
    document.getElementById("exercise-modal").classList.remove("active")
    this.pauseTimer()
    this.currentExercise = null
    this.hideVideoPlayer()
  }

  showVideoPlayer() {
    const videoContainer = document.getElementById("video-container")
    const showVideoBtn = document.getElementById("show-video")

    videoContainer.style.display = "block"
    showVideoBtn.textContent = "Hide Video"
  }

  hideVideoPlayer() {
    const videoContainer = document.getElementById("video-container")
    const showVideoBtn = document.getElementById("show-video")
    const videoFrame = document.getElementById("exercise-video")

    videoContainer.style.display = "none"
    showVideoBtn.textContent = "▶️ Watch Form Video"
    // Stop video by resetting src
    const currentSrc = videoFrame.src
    videoFrame.src = ""
    setTimeout(() => (videoFrame.src = currentSrc), 100)
  }

  // Set Logging
  loadExistingSets() {
    const container = document.getElementById("sets-container")
    container.innerHTML = ""

    const today = new Date().toISOString().slice(0, 10)
    const existingSets = this.logs.filter((log) => log.date === today && log.exerciseId === this.currentExercise.id)

    existingSets.forEach((log, index) => {
      this.createSetItem(index, log)
    })

    if (existingSets.length === 0) {
      this.addSet()
    }
  }

  addSet() {
    const container = document.getElementById("sets-container")
    const setIndex = container.children.length
    this.createSetItem(setIndex)
  }

  createSetItem(setIndex, existingLog = null) {
    const container = document.getElementById("sets-container")
    const setItem = document.createElement("div")
    setItem.className = "set-item"

    const targetReps =
      typeof this.currentExercise.targetReps === "string"
        ? this.currentExercise.targetReps.split("-")[0]
        : this.currentExercise.targetReps

    setItem.innerHTML = `
            <div class="set-header">
                <span class="set-number">Set ${setIndex + 1}</span>
                <button class="remove-set" onclick="this.parentElement.parentElement.remove()">Remove</button>
            </div>
            <div class="set-inputs">
                <div class="input-group">
                    <label>Target Reps</label>
                    <input type="number" class="target-reps" value="${existingLog?.targetReps || targetReps}" min="1">
                </div>
                <div class="input-group">
                    <label>Actual Reps</label>
                    <input type="number" class="actual-reps" value="${existingLog?.actualReps || ""}" min="0">
                </div>
                <div class="input-group">
                    <label>RIR</label>
                    <select class="rir-select">
                        <option value="">-</option>
                        <option value="0" ${existingLog?.rir === 0 ? "selected" : ""}>0</option>
                        <option value="1" ${existingLog?.rir === 1 ? "selected" : ""}>1</option>
                        <option value="2" ${existingLog?.rir === 2 ? "selected" : ""}>2</option>
                        <option value="3" ${existingLog?.rir === 3 ? "selected" : ""}>3</option>
                        <option value="4" ${existingLog?.rir === 4 ? "selected" : ""}>4</option>
                    </select>
                </div>
                <div class="input-group">
                    <label>Rest (s)</label>
                    <input type="number" class="rest-input" value="${existingLog?.restSec || this.currentExercise.restSec}" min="0">
                </div>
                <div class="input-group">
                    <label>Discomfort</label>
                    <select class="discomfort-select">
                        <option value="none" ${existingLog?.discomfort === "none" ? "selected" : ""}>None</option>
                        <option value="elbow" ${existingLog?.discomfort === "elbow" ? "selected" : ""}>Elbow</option>
                        <option value="shoulder" ${existingLog?.discomfort === "shoulder" ? "selected" : ""}>Shoulder</option>
                        <option value="wrist" ${existingLog?.discomfort === "wrist" ? "selected" : ""}>Wrist</option>
                        <option value="other" ${existingLog?.discomfort === "other" ? "selected" : ""}>Other</option>
                    </select>
                </div>
            </div>
        `

    // Add save functionality
    const inputs = setItem.querySelectorAll("input, select")
    inputs.forEach((input) => {
      input.addEventListener("change", () => {
        this.saveSet(setIndex, setItem)
      })
    })

    container.appendChild(setItem)
  }

  saveSet(setIndex, setItem) {
    const today = new Date().toISOString().slice(0, 10)

    const targetReps = Number.parseInt(setItem.querySelector(".target-reps").value)
    const actualReps = Number.parseInt(setItem.querySelector(".actual-reps").value)
    const rir = setItem.querySelector(".rir-select").value
    const restSec = Number.parseInt(setItem.querySelector(".rest-input").value)
    const discomfort = setItem.querySelector(".discomfort-select").value

    const logEntry = window.workoutGenerator.recordLog({
      date: today,
      exerciseId: this.currentExercise.id,
      setIndex: setIndex,
      targetReps: targetReps || undefined,
      actualReps: actualReps || undefined,
      rir: rir ? Number.parseInt(rir) : undefined,
      restSec: restSec || undefined,
      discomfort: discomfort,
    })

    // Remove existing log for this set
    this.logs = this.logs.filter(
      (log) => !(log.date === today && log.exerciseId === this.currentExercise.id && log.setIndex === setIndex),
    )

    // Add new log
    this.logs.push(logEntry)
    this.saveData()

    this.showToast("Set logged successfully!")
  }

  // Timer
  startTimer() {
    if (!this.timer.isRunning) {
      this.timer.isRunning = true
      this.timer.intervalId = setInterval(() => {
        if (this.timer.seconds > 0) {
          this.timer.seconds--
        } else if (this.timer.minutes > 0) {
          this.timer.minutes--
          this.timer.seconds = 59
        } else {
          this.pauseTimer()
          this.showToast("Rest time complete!")
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("ChestForge", {
              body: "Rest time complete!",
              icon: "/favicon.ico",
            })
          }
        }
        this.updateTimerDisplay()
      }, 1000)
    }
  }

  pauseTimer() {
    this.timer.isRunning = false
    if (this.timer.intervalId) {
      clearInterval(this.timer.intervalId)
      this.timer.intervalId = null
    }
  }

  resetTimer() {
    this.pauseTimer()
    if (this.currentExercise) {
      this.timer.minutes = Math.floor(this.currentExercise.restSec / 60)
      this.timer.seconds = this.currentExercise.restSec % 60
    } else {
      this.timer.minutes = 1
      this.timer.seconds = 30
    }
    this.updateTimerDisplay()
  }

  updateTimerDisplay() {
    document.getElementById("timer-minutes").textContent = this.timer.minutes.toString().padStart(2, "0")
    document.getElementById("timer-seconds").textContent = this.timer.seconds.toString().padStart(2, "0")
  }

  // Data Management
  exportData() {
    const data = {
      currentWeek: this.currentWeek,
      userId: this.userId,
      logs: this.logs,
      exportDate: new Date().toISOString(),
    }

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `chestforge-data-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)

    this.showToast("Data exported successfully!")
  }

  importData(file) {
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result)
        this.currentWeek = data.currentWeek || 1
        this.userId = data.userId || "local"
        this.logs = data.logs || []
        this.saveData()
        this.updateView()
        this.showToast("Data imported successfully!")
      } catch (error) {
        this.showToast("Error importing data: Invalid file format", "error")
      }
    }
    reader.readAsText(file)
  }

  clearData() {
    this.currentWeek = 1
    this.userId = "local"
    this.logs = []
    localStorage.removeItem("chestforge-data")
    this.updateView()
    this.showToast("All data cleared!")
  }

  // Notifications
  showToast(message, type = "success") {
    const container = document.getElementById("toast-container")
    const toast = document.createElement("div")
    toast.className = `toast ${type}`
    toast.textContent = message

    container.appendChild(toast)

    // Trigger animation
    setTimeout(() => toast.classList.add("show"), 100)

    // Remove after 3 seconds
    setTimeout(() => {
      toast.classList.remove("show")
      setTimeout(() => container.removeChild(toast), 300)
    }, 3000)
  }
}

// Initialize app when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  window.chestForgeApp = new ChestForgeApp()

  // Request notification permission
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission()
  }
})
