package com.blog.store.util;

public final class SlugUtils {

    private SlugUtils() {
        // Utility class
    }

    public static String generateSlug(String text) {
        if (text == null || text.isBlank()) {
            return "";
        }
        
        return text.toLowerCase()
                .replaceAll("[áàâãäå]", "a")
                .replaceAll("[éèêë]", "e")
                .replaceAll("[íìîï]", "i")
                .replaceAll("[óòôõö]", "o")
                .replaceAll("[úùûü]", "u")
                .replace("ç", "c")
                .replace("ñ", "n")
                .replaceAll("[^a-z0-9\\s-]", "")
                .replaceAll("\\s+", "-")
                .replaceAll("-+", "-")
                .replaceAll("(^-)|(-$)", "");
    }
}
