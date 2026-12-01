import mongoose from "mongoose";

const contactSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
      index: true,
    },
    name: {
      type: String,
      required: [true, "Contact name is required"],
      trim: true,
    },
    title: {
      type: String,
      trim: true,
      default: "",
    },
    jobTitle: {
      type: String,
      trim: true,
      default: "",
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
    tags: {
      type: [String],
      default: [],
    },
    favorite: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete ret.__v;
        if (!ret.title && ret.jobTitle) ret.title = ret.jobTitle;
        if (!ret.jobTitle && ret.title) ret.jobTitle = ret.title;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

contactSchema.index({ owner: 1, name: 1 });
contactSchema.index({ owner: 1, email: 1 });
contactSchema.index({ owner: 1, favorite: 1 });

contactSchema.pre("save", function (next) {
  if (this.title && !this.jobTitle) this.jobTitle = this.title;
  if (this.jobTitle && !this.title) this.title = this.jobTitle;
  next();
});

export const Contact = mongoose.model("Contact", contactSchema);
