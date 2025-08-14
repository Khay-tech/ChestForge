// Pure JavaScript implementation of the chest workout generator
class ChestWorkoutGenerator {
  constructor() {
    this.EXERCISES = [
      {
        id: "pushup_standard",
        name: "Standard Push-Up",
        angle: "flat",
        baseDifficulty: 3,
        jointFriendliness: 9,
        tags: ["pushup"],
        videoUrl: "https://www.youtube.com/embed/IODxDxX7oi4",
      },
      {
        id: "pushup_feet_elev",
        name: "Feet-Elevated Push-Up",
        angle: "incline",
        baseDifficulty: 5,
        jointFriendliness: 8,
        tags: ["pushup"],
        videoUrl: "https://www.youtube.com/embed/SKPab2YC8BE",
      },
      {
        id: "pushup_decline",
        name: "Decline Push-Up",
        angle: "decline",
        baseDifficulty: 4,
        jointFriendliness: 8,
        tags: ["pushup"],
        videoUrl: "https://www.youtube.com/embed/SKPab2YC8BE",
      },
      {
        id: "pushup_wide",
        name: "Wide Push-Up",
        angle: "flat",
        baseDifficulty: 4,
        jointFriendliness: 7,
        tags: ["pushup"],
        videoUrl: "https://www.youtube.com/embed/rr6GwUqR8DE",
      },
      {
        id: "pushup_diamond",
        name: "Diamond Push-Up",
        angle: "flat",
        baseDifficulty: 5,
        jointFriendliness: 7,
        tags: ["pushup"],
        videoUrl: "https://www.youtube.com/embed/J0DnG1_S92I",
      },
      {
        id: "pushup_archer",
        name: "Archer Push-Up",
        angle: "flat",
        baseDifficulty: 7,
        jointFriendliness: 6,
        tags: ["pushup"],
        videoUrl: "https://www.youtube.com/embed/Ll8JNKs4xNE",
      },
      {
        id: "pushup_pseudo_planche",
        name: "Pseudo-Planche Lean Push-Up",
        angle: "flat",
        baseDifficulty: 7,
        jointFriendliness: 6,
        tags: ["pushup"],
        videoUrl: "https://www.youtube.com/embed/Cdmg0CfMZeo",
      },
      {
        id: "floor_press_db_band",
        name: "Floor Press (DB/Band)",
        angle: "flat",
        baseDifficulty: 5,
        jointFriendliness: 9,
        tags: ["press", "dumbbell", "band"],
        videoUrl: "https://www.youtube.com/embed/uUGDRwge4F8",
      },
      {
        id: "fly_db_band",
        name: "Chest Fly (DB/Band)",
        angle: null,
        baseDifficulty: 4,
        jointFriendliness: 8,
        tags: ["fly", "dumbbell", "band"],
        videoUrl: "https://www.youtube.com/embed/eozdVDA78K0",
      },
      {
        id: "squeeze_press",
        name: "Squeeze Press (DB)",
        angle: "flat",
        baseDifficulty: 5,
        jointFriendliness: 8,
        tags: ["press", "dumbbell"],
        videoUrl: "https://www.youtube.com/embed/uUGDRwge4F8",
      },
      {
        id: "chair_dip",
        name: "Chair Dip",
        angle: "decline",
        baseDifficulty: 6,
        jointFriendliness: 6,
        tags: ["dip"],
        videoUrl: "https://www.youtube.com/embed/0326dy_-CzM",
      },
    ]

    this.VARIATION_ORDER = ["standard", "pause", "tempo", "explosive", "weighted", "banded", "archer", "pseudo_planche"]

    this.VOLUME_TARGETS = {
      accumulation: { min: 12, max: 18 },
      intensification: { min: 10, max: 14 },
      peak: { min: 10, max: 14 },
      deload: { min: 8, max: 10 },
    }

    this.REST_RANGE = {
      accumulation: { base: 90, explosive: 120 },
      intensification: { base: 120, explosive: 150 },
      peak: { base: 120, explosive: 150 },
      deload: { base: 90, explosive: 120 },
    }

    this.PHASE_RIR = {
      accumulation: 2,
      intensification: 1,
      peak: 1,
      deload: 3,
    }

    this.JOINT_FRIENDLY_SWAP = {
      pushup_diamond: "pushup_wide",
      chair_dip: "floor_press_db_band",
    }
  }

  // Utility functions
  clamp(x, lo, hi) {
    return Math.max(lo, Math.min(hi, x))
  }

  // Deterministic PRNG
  mulberry32(seed) {
    return () => {
      let t = (seed += 0x6d2b79f5)
      t = Math.imul(t ^ (t >>> 15), t | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  hashStr(s) {
    let h = 2166136261 >>> 0
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i)
      h = Math.imul(h, 16777619)
    }
    return h >>> 0
  }

  choose(rng, arr) {
    return arr[Math.floor(rng() * arr.length)]
  }

  // Phase determination
  getPhase(week) {
    if (week <= 0) week = 1
    if (week <= 3) return "accumulation"
    if (week <= 6) return "intensification"
    if (week === 7) return "peak"
    return "deload"
  }

  // Performance analysis
  summarizeRecentChest(recentLogs, daysWindow = 10) {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - daysWindow)

    const chestLogs = recentLogs.filter((l) => {
      const d = new Date(l.date)
      return d >= cutoff
    })

    if (chestLogs.length === 0) {
      return {
        date: new Date().toISOString().slice(0, 10),
        exerciseIds: [],
        avgRIR: null,
        hitRate: null,
        discomfortFlags: [],
      }
    }

    let hits = 0,
      total = 0,
      rirSum = 0,
      rirCnt = 0
    const flags = []
    const exerciseSet = new Set()

    for (const l of chestLogs) {
      exerciseSet.add(l.exerciseId)
      if (typeof l.actualReps === "number" && typeof l.targetReps === "number") {
        total++
        if (l.actualReps >= l.targetReps) hits++
      }
      if (typeof l.rir === "number") {
        rirSum += l.rir
        rirCnt++
      }
      if (l.discomfort && l.discomfort !== "none") flags.push(l.discomfort)
    }

    return {
      date: new Date().toISOString().slice(0, 10),
      exerciseIds: [...exerciseSet],
      avgRIR: rirCnt ? rirSum / rirCnt : null,
      hitRate: total ? hits / total : null,
      discomfortFlags: flags,
    }
  }

  // Exercise selection helpers
  selectAnglesForWeek(week) {
    const orders = [
      ["flat", "incline", "decline"],
      ["incline", "decline", "flat"],
      ["decline", "flat", "incline"],
    ]
    const idx = (week - 1) % orders.length
    return orders[idx]
  }

  pickByAngle(angle, excludeIds = []) {
    return this.EXERCISES.filter((e) => e.angle === angle && !excludeIds.includes(e.id))
  }

  maybeJointFriendly(spec, perf) {
    const hasDiscomfort = perf.discomfortFlags && perf.discomfortFlags.length > 0
    if (!hasDiscomfort) return spec
    const swapTo = this.JOINT_FRIENDLY_SWAP[spec.id]
    if (!swapTo) return spec
    const alt = this.EXERCISES.find((e) => e.id === swapTo)
    return alt || spec
  }

  // Variation helpers
  nextVariation(current) {
    const idx = this.VARIATION_ORDER.indexOf(current)
    return this.VARIATION_ORDER[this.clamp(idx + 1, 0, this.VARIATION_ORDER.length - 1)]
  }

  prevVariation(current) {
    const idx = this.VARIATION_ORDER.indexOf(current)
    return this.VARIATION_ORDER[this.clamp(idx - 1, 0, this.VARIATION_ORDER.length - 1)]
  }

  // Exercise prescription building
  defaultVariationFor(spec, phase) {
    if (spec.tags && spec.tags.includes("pushup")) {
      if (phase === "accumulation") return "standard"
      if (phase === "intensification") return "tempo"
      if (phase === "peak") return "explosive"
      return "pause"
    }
    if (spec.tags && spec.tags.includes("press")) return phase === "intensification" ? "pause" : "standard"
    if (spec.tags && spec.tags.includes("fly")) return "tempo"
    return "standard"
  }

  baseRest(phase, explosive = false) {
    const rr = this.REST_RANGE[phase]
    return explosive ? rr.explosive : rr.base
  }

  targetRepString(phase) {
    switch (phase) {
      case "accumulation":
        return "10-15"
      case "intensification":
        return "8-12"
      case "peak":
        return "6-10"
      case "deload":
        return "8-12"
    }
  }

  buildPrescription(ctx, spec, opts) {
    const variation = this.defaultVariationFor(spec, ctx.phase)
    const restSec = this.baseRest(ctx.phase, !!opts.explosive)
    const target = opts.accessory ? (ctx.phase === "accumulation" ? "12-15" : "10-12") : this.targetRepString(ctx.phase)

    return {
      id: spec.id,
      name: spec.name,
      variation,
      sets: opts.sets,
      targetReps: target,
      rir: this.PHASE_RIR[ctx.phase],
      tempo:
        variation === "tempo"
          ? ctx.phase === "accumulation"
            ? "3-1-X-1"
            : "4-0-X-1"
          : variation === "pause"
            ? "2-2-X-1"
            : undefined,
      restSec,
      angle: spec.angle,
      stimulus: [spec.angle || "flat"],
      videoUrl: spec.videoUrl,
    }
  }

  applyProgression(ctx, presc) {
    if (ctx.phase === "deload") {
      const easierVar = this.prevVariation(presc.variation)
      return {
        ...presc,
        variation: easierVar,
        sets: Math.max(2, Math.round(presc.sets * 0.6)),
        restSec: Math.max(60, Math.round(presc.restSec * 0.9)),
        rir: 3,
      }
    }

    const { perf } = ctx
    const avgRIR = perf.avgRIR || 2
    const hitRate = perf.hitRate || 0.8

    // Upgrade when easy
    if (avgRIR <= 1 && hitRate >= 0.7) {
      const choice = Math.floor(ctx.rng() * 4)
      if (typeof presc.targetReps === "string") {
        const [lo, hi] = presc.targetReps.split("-").map(Number)
        if (choice === 0) {
          return { ...presc, targetReps: `${lo + 1}-${hi + 1}` }
        }
      }
      if (choice === 1) {
        return { ...presc, sets: presc.sets + 1 }
      }
      if (choice === 2) {
        return { ...presc, variation: this.nextVariation(presc.variation) }
      }
      return { ...presc, restSec: Math.max(60, Math.round(presc.restSec * 0.85)) }
    }

    // Downgrade when struggling
    if (avgRIR >= 3 || hitRate < 0.8) {
      if (typeof presc.targetReps === "string") {
        const [lo, hi] = presc.targetReps.split("-").map(Number)
        return {
          ...presc,
          targetReps: `${Math.max(6, lo - 2)}-${Math.max(8, hi - 2)}`,
          variation: this.prevVariation(presc.variation),
          restSec: Math.round(presc.restSec * 1.2),
          rir: this.clamp((presc.rir || 2) + 1, 1, 3),
        }
      }
      return {
        ...presc,
        variation: this.prevVariation(presc.variation),
        restSec: Math.round(presc.restSec * 1.2),
        rir: this.clamp((presc.rir || 2) + 1, 1, 3),
      }
    }

    return presc
  }

  buildDay(ctx, dateISO, angle) {
    const exclude = []
    let main1 = this.choose(ctx.rng, this.pickByAngle(angle, exclude))
    main1 = this.maybeJointFriendly(main1, ctx.perf)
    exclude.push(main1.id)

    const altAngle = angle === "flat" ? (ctx.rng() < 0.5 ? "incline" : "decline") : "flat"
    let main2 = this.choose(ctx.rng, this.pickByAngle(altAngle, exclude))
    main2 = this.maybeJointFriendly(main2, ctx.perf)
    exclude.push(main2.id)

    const thirdAngle = angle === "decline" ? "incline" : "decline"
    let main3 = this.choose(ctx.rng, this.pickByAngle(thirdAngle, exclude))
    main3 = this.maybeJointFriendly(main3, ctx.perf)
    exclude.push(main3.id)

    const accessory = this.maybeJointFriendly(
      this.choose(
        ctx.rng,
        this.EXERCISES.filter((e) => e.id === "fly_db_band" || e.id === "squeeze_press"),
      ),
      ctx.perf,
    )

    const v = this.VOLUME_TARGETS[ctx.phase]
    const totalSets = Math.round((v.min + v.max) / 2)
    const s1 = Math.max(3, Math.round(totalSets * 0.4))
    const s2 = Math.max(3, Math.round(totalSets * 0.35))
    const s3 = Math.max(2, Math.round(totalSets * 0.2))
    const sAcc = Math.max(2, totalSets - (s1 + s2 + s3))

    const explosiveAllowed = ctx.phase === "peak" || ctx.phase === "intensification"

    let ex1 = this.buildPrescription(ctx, main1, { sets: s1, explosive: explosiveAllowed && ctx.rng() < 0.3 })
    let ex2 = this.buildPrescription(ctx, main2, { sets: s2, explosive: explosiveAllowed && ctx.rng() < 0.3 })
    let ex3 = this.buildPrescription(ctx, main3, { sets: s3, explosive: false })
    let acc = this.buildPrescription(ctx, accessory, { sets: sAcc, accessory: true })

    ex1 = this.applyProgression(ctx, ex1)
    ex2 = this.applyProgression(ctx, ex2)
    ex3 = this.applyProgression(ctx, ex3)
    acc = this.applyProgression(ctx, acc)

    const warmup = [
      { name: "Scap Push-Up", timeSec: 45 },
      { name: "Band Pull-Apart", reps: 20 },
      { name: "Easy Push-Ups", reps: 10 },
    ]

    const cooldown = [
      { name: "Doorway Pec Stretch", timeSec: 60 },
      { name: "Child's Pose with Reach", timeSec: 45 },
    ]

    return {
      dayType: "chest",
      date: dateISO,
      phase: ctx.phase,
      targetStimulus: [angle, "inner", "outer"],
      exercises: [ex1, ex2, ex3],
      accessories: [acc],
      warmup,
      cooldown,
      notes: "Elbows ~45°, control eccentric, slight protraction at top. Stop if shoulder pain.",
    }
  }

  // Public API
  getWeeklyPlan(input) {
    const phase = this.getPhase(input.week)
    const perf = this.summarizeRecentChest(input.recentLogs)
    const rng = this.mulberry32(this.hashStr(`${input.userId}|week:${input.week}|seed`))

    const angles = this.selectAnglesForWeek(input.week)
    const today = new Date()
    const baseMonday = new Date(today)
    const day = baseMonday.getDay()
    const deltaToMon = (1 - day + 7) % 7
    baseMonday.setDate(baseMonday.getDate() + deltaToMon)

    const dates = [0, 2, 4].map((offset) => {
      const d = new Date(baseMonday)
      d.setDate(baseMonday.getDate() + offset)
      return d.toISOString().slice(0, 10)
    })

    const ctx = { rng, week: input.week, phase, perf }
    const days = [
      this.buildDay(ctx, dates[0], angles[0]),
      this.buildDay(ctx, dates[1], angles[1]),
      this.buildDay(ctx, dates[2], angles[2]),
    ]

    return { week: input.week, phase, days }
  }

  getTodayPlan(input) {
    const phase = this.getPhase(input.week)
    const perf = this.summarizeRecentChest(input.recentLogs)
    const dateISO = input.dateISO.slice(0, 10)
    const rng = this.mulberry32(this.hashStr(`${input.userId}|date:${dateISO}|week:${input.week}`))
    const angles = this.selectAnglesForWeek(input.week)
    const angle = this.choose(rng, angles)
    const ctx = { rng, week: input.week, phase, perf }
    return this.buildDay(ctx, dateISO, angle)
  }

  recordLog(partial) {
    return {
      date: partial.date || new Date().toISOString().slice(0, 10),
      exerciseId: partial.exerciseId,
      setIndex: partial.setIndex || 0,
      targetReps: partial.targetReps,
      actualReps: partial.actualReps,
      rir: typeof partial.rir === "number" ? this.clamp(partial.rir, 0, 4) : undefined,
      restSec: partial.restSec && partial.restSec > 0 ? Math.round(partial.restSec) : undefined,
      discomfort: partial.discomfort || "none",
      notes: partial.notes,
    }
  }

  derivePRs(recentLogs) {
    let bestTwoMin = 0
    let bestSingleSet = 0
    for (const l of recentLogs) {
      if (l.exerciseId.includes("pushup") && typeof l.actualReps === "number") {
        bestSingleSet = Math.max(bestSingleSet, l.actualReps)
      }
      if (l.exerciseId === "pushup_standard" && l.targetReps === 120 && typeof l.actualReps === "number") {
        bestTwoMin = Math.max(bestTwoMin, l.actualReps)
      }
    }
    return { bestTwoMin, bestSingleSet }
  }
}

// Global instance
window.workoutGenerator = new ChestWorkoutGenerator()
