import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
      index: true,
    },
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["Pending", "In Progress", "Completed"],
      default: "Pending",
      index: true,
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
      index: true,
    },
    dueDate: {
      type: Date,
      default: null,
      index: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    relatedLead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      default: null,
      index: true,
    },
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      default: null,
    },
    relatedContact: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contact",
      default: null,
      index: true,
    },
    contact: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contact",
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete ret.__v;
        if (!ret.relatedLead && ret.lead) ret.relatedLead = ret.lead;
        if (!ret.lead && ret.relatedLead) ret.lead = ret.relatedLead;
        if (!ret.relatedContact && ret.contact) ret.relatedContact = ret.contact;
        if (!ret.contact && ret.relatedContact) ret.contact = ret.relatedContact;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

taskSchema.index({ owner: 1, status: 1, dueDate: 1 });

taskSchema.pre("save", function (next) {
  // Sync lead and relatedLead
  if (this.relatedLead && !this.lead) this.lead = this.relatedLead;
  if (this.lead && !this.relatedLead) this.relatedLead = this.lead;

  // Sync contact and relatedContact
  if (this.relatedContact && !this.contact) this.contact = this.relatedContact;
  if (this.contact && !this.relatedContact) this.relatedContact = this.contact;

  // Handle completion timestamps
  if (this.isModified("status")) {
    if (this.status === "Completed") {
      if (!this.completedAt) {
        this.completedAt = new Date();
      }
    } else {
      this.completedAt = null;
    }
  }

  next();
});

export const Task = mongoose.model("Task", taskSchema);
