---
title:          "ReLATE: Learning Relative Representations for Post-Hoc Multimodal Alignment"
date:           2025-11-01
selected:       true
type:           publication
tags:           ["# multimodal alignment", "# vision-language", "# pathology"]
pub:            "Under review at IEEE Transactions on Pattern Analysis and Machine Intelligence (TPAMI)"
venue_short:    "arXiv / TPAMI"
venue_note:     "under review"
abstract: >-
  Post-hoc multimodal alignment connects independently pretrained vision and language encoders while keeping them frozen, an alternative to joint pretraining when paired data are scarce.
  ReLATE learns modality-specific anchors that define relative representations: each image patch and text token is represented by its similarities to the anchors in its own frozen feature space, and Anchor-wise Similarity Pooling aggregates these similarities per anchor.
  A symmetric contrastive objective aligns the two modalities by updating only the anchors.
  ReLATE improves over compared post-hoc alignment methods on 13 general-domain benchmarks across four vision–language tasks, and, aligning frozen pathology image and biomedical language encoders, matches or exceeds pathology-specific VLMs on three zero-shot classification benchmarks.
authors:
  - Shiwon Kim
  - JaeSeong Hong
  - Yu Rang Park#
links:
  Paper: https://arxiv.org/abs/2605.16834
---
