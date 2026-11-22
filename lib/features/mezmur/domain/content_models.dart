import 'package:flutter/material.dart';

class CategoryItem {
  final String id;
  final String amharicName;
  final String oromoName;
  final String amharicDescription;
  final String oromoDescription;
  final IconData icon;
  final Color accentColor;
  final String? imagePath;

  const CategoryItem({
    required this.id,
    required this.amharicName,
    required this.oromoName,
    required this.amharicDescription,
    required this.oromoDescription,
    required this.icon,
    required this.accentColor,
    this.imagePath,
  });
}

class HymnItem {
  final String id;
  final String categoryId;
  final int hymnNumber;
  final String amharicTitle;
  final String oromoTitle;
  final String amharicLyrics;
  final String oromoLyrics;
  final String authorOrTradition;

  const HymnItem({
    required this.id,
    required this.categoryId,
    required this.hymnNumber,
    required this.amharicTitle,
    required this.oromoTitle,
    required this.amharicLyrics,
    required this.oromoLyrics,
    this.authorOrTradition = '',
  });
}
