import mongoose from "mongoose";

const leadSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
      index: true,
    },
    name: {
      type: String,
      required: [true, "Lead name is required"],
      trim: true,
    },
    company: {
      type: String,
      trim: true,
      default: "",
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["New", "Qualified", "Proposal", "Won", "Lost"],
      default: "New",
      index: true,
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
      index: true,
    },
    source: {
      type: String,
      default: "Website",
      index: true,
    },
    value: {
      type: Number,
      min: [0, "Deal value cannot be negative"],
      default: 0,
    },
    dealValue: {
      type: Number,
      min: [0, "Deal value cannot be negative"],
      default: 0,
    },
    expectedCloseDate: {
      type: Date,
      default: null,
    },
    contact: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contact",
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    tags: {
      type: [String],
      default: [],
    },
    order: {
      type: Number,
      default: 0,
      index: true,
    },
    aiSummary: {
      type: String,
      default: "",
    },
    summary: {
      type: String,
      default: "",
    },
    riskScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    aiRiskScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    suggestedPriority: {
      type: String,
      default: "",
    },
    nextAction: {
      type: String,
      default: "",
    },
    nextBestAction: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete ret.__v;
        // Keep value and dealValue in sync
        if (ret.value !== undefined && ret.dealValue === undefined) ret.dealValue = ret.value;
        if (ret.dealValue !== undefined && ret.value === undefined) ret.value = ret.dealValue;
        // Keep summary aliases in sync
        if (ret.aiSummary && !ret.summary) ret.summary = ret.aiSummary;
        if (ret.summary && !ret.aiSummary) ret.aiSummary = ret.summary;
        // Keep risk score aliases in sync
        if (ret.aiRiskScore !== null && ret.riskScore === null) ret.riskScore = ret.aiRiskScore;
        if (ret.riskScore !== null && ret.aiRiskScore === null) ret.aiRiskScore = ret.riskScore;
        // Keep next action aliases in sync
        if (ret.nextBestAction && !ret.nextAction) ret.nextAction = ret.nextBestAction;
        if (ret.nextAction && !ret.nextBestAction) ret.nextBestAction = ret.nextAction;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

leadSchema.index({ owner: 1, status: 1, order: 1 });
leadSchema.index({ owner: 1, createdAt: -1 });
leadSchema.index({ owner: 1, value: -1 });

// Sync aliases before saving
leadSchema.pre("save", function (next) {
  if (this.value !== undefined && (this.dealValue === undefined || this.dealValue === 0)) {
    this.dealValue = this.value;
  }
  if (this.dealValue !== undefined && (this.value === undefined || this.value === 0)) {
    this.value = this.dealValue;
  }
  if (this.aiSummary && !this.summary) this.summary = this.aiSummary;
  if (this.summary && !this.aiSummary) this.aiSummary = this.summary;
  if (this.aiRiskScore !== null && this.riskScore === null) this.riskScore = this.aiRiskScore;
  if (this.riskScore !== null && this.aiRiskScore === null) this.aiRiskScore = this.riskScore;
  if (this.nextBestAction && !this.nextAction) this.nextAction = this.nextBestAction;
  if (this.nextAction && !this.nextBestAction) this.nextBestAction = this.nextAction;
  next();
});

export const Lead = mongoose.model("Lead", leadSchema);
